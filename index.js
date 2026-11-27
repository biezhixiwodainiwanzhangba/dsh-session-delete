/**
 * Delete Session — Host half (v4).
 *
 * v4 widens the delete scope from "the session directory" to everything a
 * session leaves behind, and backs up everything it removes:
 *
 *   session      the stored session log directory (the session itself)
 *   cache        <DSH_HOME>/storages/session_projcache/sessions/<id>.json
 *   attachments  content-addressed blobs under <DSH_HOME>/attachments/v1/objects
 *                referenced by the session's own image/file blocks
 *   spill        the temporary dsh-spill-* roots under %TEMP%, in the
 *                session-<id12> subtree that belongs to the session
 *   artifacts    files the session wrote, recovered from its tool calls
 *
 * Subagent sessions are part of the same tree: every descendant reached
 * through `header.parentSession` is planned, backed up and removed with the
 * session the user picked, so a deleted parent never strands its children.
 *
 * Attachments are content-addressed and therefore shareable. Before a blob is
 * removed this service asks the session corpus whether any surviving session
 * references it, and keeps the blob when one does.
 *
 * The stored corpus is read through one fast path and one portable path:
 *   - raw zstd frames (concatenated one frame per record) walked here, when
 *     this runtime exposes zlib.zstdDecompressSync, and
 *   - `sessionQuery.readSession(id)`, which replays through the backend.
 *
 * A session that is still active is stopped first instead of refused: it is
 * archived with `stopActivity`, which durably gates every future wake and
 * cancels the running turn, subagent descendants, jobs and schedules through
 * the user's own stop paths. A failed deletion never leaves it archived.
 *
 * Backup destinations stay outside the session storage root: the backend
 * treats every directory under its root as a project directory and every
 * generation file it finds as a stored session, so a backup placed inside the
 * root makes one session id visible twice and breaks the session list.
 *
 * The Host half exposes the operations to the Web UI as a Typert Remote in
 * source (SRC) mode: the API Gateway discovers the service through the
 * `typertRemote` binding and the prototype method markers below, so this file
 * needs no runtime imports beyond Node builtins. Method parameter names are
 * the wire field names; a final `signal` parameter opts into cancellation.
 */

import * as zlib from "node:zlib";
import { existsSync, statSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, rmdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";

/** This package's identity; also the Loader row's module name. */
const PACKAGE_NAME = "@local/dsh-session-delete-v5";

/** Reported in every backup manifest. */
const PLUGIN_VERSION = "2.1.0";

/** Method-marker key the API Gateway reads from a Remote service prototype. */
const REMOTE_METHODS_KEY = "@deepseek-ai/dsh-typert-protocol/remote-methods";

/** The resource categories, in confirmation-dialog order. */
const GROUPS = Object.freeze(["session", "cache", "attachments", "spill", "artifacts"]);

/** Every delete category defaults to on. */
const DEFAULT_DELETE = Object.freeze({
  session: true,
  cache: true,
  attachments: true,
  spill: true,
  artifacts: true,
});

/** Tools whose arguments name a written file directly. */
const WRITE_TOOL_NAMES = new Set([
  "write",
  "edit",
  "multi_edit",
  "append",
  "apply_patch",
  "notebook_edit",
  "create_file",
  "str_replace_editor",
]);

/** Argument keys that carry a written path. */
const ARTIFACT_ARG_KEYS = Object.freeze([
  "file_path",
  "filePath",
  "path",
  "notebook_path",
  "target_file",
  "absolute_path",
]);

/** Umbrella tools whose own code body names written paths. */
const CODE_TOOL_NAMES = new Set(["run_code", "code", "execute_code"]);

/**
 * Write patterns inside an umbrella tool's code body. Only calls that name a
 * write API are matched, so a read path never becomes a deletion candidate.
 */
const CODE_WRITE_PATTERNS = Object.freeze([
  /tools\.(?:write|edit|multi_edit|append)\s*\([\s\S]{0,600}?["']?(?:file_path|filePath|path)["']?\s*:\s*(["'`])([^"'`\n]{2,400})\1/g,
  /\b(?:writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|outputFile)\s*\(\s*(["'`])([^"'`\n]{2,400})\1/g,
]);

/** Live config holder; `apply` refreshes it whenever the Loader re-applies the row. */
const runtime = { config: normalizeConfig({}) };

/** Whether this runtime can inflate the corpus' concatenated zstd frames itself. */
const ZSTD_AVAILABLE = typeof zlib.zstdDecompressSync === "function";

/** Normalize an arbitrary category list into a de-duplicated subset of GROUPS. */
function normalizeKeys(raw, fallback) {
  if (raw === null) return null;
  if (!Array.isArray(raw)) return fallback;
  const seen = new Set();
  for (const entry of raw) {
    if (typeof entry === "string" && GROUPS.includes(entry)) seen.add(entry);
  }
  // An explicit empty list means "back up nothing", which must stay empty
  // rather than collapsing back into the fallback.
  return GROUPS.filter((key) => seen.has(key));
}

function normalizeConfig(raw) {
  const value = typeof raw === "object" && raw !== null ? raw : {};
  const backup = typeof value.backup === "object" && value.backup !== null ? value.backup : {};
  const del = typeof value.delete === "object" && value.delete !== null ? value.delete : {};
  // Legacy rows carried a single `scope` switch; map it onto the category list
  // so an upgraded profile keeps backing up what it used to.
  const rawScope = typeof backup.scope === "string" ? backup.scope : "";
  const scopeKeys = rawScope === "session-dir" || rawScope === "session"
    ? ["session"]
    : rawScope === "log-files" || rawScope === "logs"
      ? ["session"]
      : rawScope === "all"
        ? GROUPS
        : null;
  const keys = backup.keys === undefined ? scopeKeys : normalizeKeys(backup.keys, scopeKeys);
  return {
    backup: {
      enabled: backup.enabled !== false,
      keys,
      destination: typeof backup.destination === "string" ? backup.destination.trim() : "",
    },
    delete: {
      session: del.session !== false,
      cache: del.cache !== false,
      attachments: del.attachments !== false,
      spill: del.spill !== false,
      artifacts: del.artifacts !== false,
    },
    sessionsRoot: typeof value.sessionsRoot === "string" ? value.sessionsRoot.trim() : "",
  };
}

/** Merge a per-deletion override over the configured delete categories. */
function resolveDeleteScope(overrides, configured) {
  const source = typeof overrides === "object" && overrides !== null ? overrides : {};
  const result = {};
  for (const key of GROUPS) result[key] = source[key] === undefined ? configured[key] : source[key] === true;
  return result;
}

/** A boolean category map from an explicit key list (`null` = every category). */
function scopeFromKeys(keys) {
  const result = {};
  for (const key of GROUPS) result[key] = keys === null ? true : keys.includes(key);
  return result;
}

/** Which categories the backup should copy, independent of what gets deleted. */
function resolveBackupKeys(overrides, configured) {
  const source = typeof overrides === "object" && overrides !== null ? overrides : {};
  if (source.backupKeys !== undefined) return normalizeKeys(source.backupKeys, []) ?? GROUPS;
  return configured === null ? GROUPS : configured;
}

/**
 * A structured Remote failure: the Gateway forwards `isDSHRemoteError`,
 * `code`, and `details` verbatim, so the Client sees a typed `result.error`.
 */
function remoteError(code, message, details = {}) {
  const error = new Error(message);
  error.name = "RemoteError";
  error.isDSHRemoteError = true;
  error.code = code;
  error.details = details;
  return error;
}

/** Encode one string as a single safe path segment (mirrors the JSONL backend). */
function encodeSegment(raw) {
  if (raw === ".") return "~002E";
  if (raw === "..") return "~002E~002E";
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const ch = String.fromCharCode(code);
    if (ch !== "~" && /^[A-Za-z0-9._-]$/.test(ch)) out += ch;
    else out += `~${code.toString(16).toUpperCase().padStart(4, "0")}`;
  }
  return out;
}

/** Decode one directory name back into the identifier the backend encoded. */
function decodeSegment(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === "~" && i + 4 < raw.length) {
      const hex = raw.slice(i + 1, i + 5);
      if (/^[0-9A-F]{4}$/.test(hex)) {
        out += String.fromCharCode(Number.parseInt(hex, 16));
        i += 4;
        continue;
      }
    }
    out += raw[i];
  }
  return out;
}

/** The safe default backup home: a sibling of the session storage root. */
function defaultDestination(root) {
  return root === "" ? "" : join(dirname(root), "session-backups");
}

/** Whether `child` equals `parent` or lies inside it. */
function insidePath(parent, child) {
  if (parent === "" || child === "") return false;
  const outer = resolve(parent);
  const inner = resolve(child);
  if (process.platform === "win32") {
    const lower = (value) => value.toLowerCase();
    return lower(inner) === lower(outer) || lower(inner).startsWith(`${lower(outer)}${sep}`);
  }
  return inner === outer || inner.startsWith(`${outer}${sep}`);
}

/** Refuse a backup destination that would corrupt session storage. */
function assertSafeDestination(root, destination) {
  if (destination === "") return;
  if (!isAbsolute(destination)) {
    throw remoteError("session-delete/invalid-destination", "The backup destination must be an absolute path.", { destination });
  }
  if (insidePath(root, destination)) {
    throw remoteError(
      "session-delete/invalid-destination",
      `The backup destination must be outside the session storage directory (${root}); storing session backups there breaks the session list.`,
      { destination, root },
    );
  }
}

/** Whether a filesystem failure means the files are still held open. */
function isBusyError(error) {
  const code = error && error.code;
  return code === "EBUSY" || code === "EPERM" || code === "EACCES" || code === "ENOTEMPTY";
}

const delay = (ms) => new Promise((resolveDelay) => setTimeout(resolveDelay, ms));

/** Byte size of a file or directory tree. */
async function measure(path) {
  try {
    const info = await stat(path);
    if (!info.isDirectory()) return { bytes: info.size, kind: "file" };
    let total = 0;
    const entries = await readdir(path, { withFileTypes: true });
    for (const entry of entries) {
      const child = await measure(join(path, entry.name));
      total += child.bytes;
    }
    return { bytes: total, kind: "dir" };
  } catch {
    return { bytes: 0, kind: "file" };
  }
}

// ---------------------------------------------------------------------------
// Corpus reading
// ---------------------------------------------------------------------------

/**
 * Byte ranges of every concatenated zstd frame in a log. The JSONL backend
 * writes one frame per record, and a streaming decoder stops at the first
 * frame boundary, so the frames are walked here instead.
 */
function frameRanges(buffer) {
  const ranges = [];
  let offset = 0;
  while (offset + 5 <= buffer.length) {
    if (buffer[offset] !== 0x28 || buffer[offset + 1] !== 0xb5 || buffer[offset + 2] !== 0x2f || buffer[offset + 3] !== 0xfd) break;
    const start = offset;
    offset += 4;
    const descriptor = buffer[offset];
    offset += 1;
    const fcsFlag = descriptor >> 6;
    const singleSegment = (descriptor >> 5) & 1;
    const hasChecksum = (descriptor >> 2) & 1;
    const dictFlag = descriptor & 3;
    if (!singleSegment) offset += 1;
    offset += dictFlag === 0 ? 0 : dictFlag === 1 ? 1 : dictFlag === 2 ? 2 : 4;
    if (fcsFlag === 0) {
      if (singleSegment) offset += 1;
    } else if (fcsFlag === 1) {
      offset += 2;
    } else if (fcsFlag === 2) {
      offset += 4;
    } else {
      offset += 8;
    }
    let finished = false;
    while (offset + 3 <= buffer.length) {
      const header = buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
      offset += 3;
      const last = header & 1;
      const blockType = (header >> 1) & 3;
      const blockSize = header >>> 3;
      if (blockType === 3) {
        finished = true;
        break;
      }
      offset += blockSize;
      if (last === 1) break;
    }
    if (finished) break;
    if (hasChecksum) offset += 4;
    if (offset > buffer.length) offset = buffer.length;
    ranges.push([start, offset]);
  }
  return ranges;
}

/** Decode one stored log into its JSONL text. */
async function readLogText(file) {
  const buffer = await readFile(file);
  if (!file.endsWith(".zstd")) return buffer.toString("utf8");
  if (!ZSTD_AVAILABLE) return "";
  const ranges = frameRanges(buffer);
  if (ranges.length === 0) return "";
  const chunks = [];
  for (const [start, end] of ranges) {
    try {
      chunks.push(zlib.zstdDecompressSync(buffer.subarray(start, end)).toString("utf8"));
    } catch {}
  }
  return chunks.join("");
}

/** Normalise a sha256 attachment id to its hex body. */
function attachmentHex(id) {
  if (typeof id !== "string") return null;
  const value = id.startsWith("sha256:") ? id.slice(7) : id;
  return /^[0-9a-f]{64}$/.test(value) ? value : null;
}

/** Collect every attachment reference inside one parsed record. */
function collectAttachmentRefs(node, sink) {
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectAttachmentRefs(item, sink);
    return;
  }
  const attachment = node.attachment;
  if (attachment !== null && typeof attachment === "object" && typeof attachment.attachmentId === "string") {
    const hex = attachmentHex(attachment.attachmentId);
    if (hex !== null && !sink.has(hex)) sink.set(hex, attachment);
  }
  for (const key of Object.keys(node)) collectAttachmentRefs(node[key], sink);
}

/** Where the code of an umbrella tool writes a file. */
function scanCodeForWrites(code, sink) {
  for (const pattern of CODE_WRITE_PATTERNS) {
    pattern.lastIndex = 0;
    let match = pattern.exec(code);
    while (match !== null) {
      const candidate = match[2];
      if (typeof candidate === "string" && candidate.length > 1) sink.push(candidate);
      match = pattern.exec(code);
    }
  }
}

/** Written paths named by one `tool/call` payload. */
function collectArtifactArgs(data, sink) {
  if (data === null || typeof data !== "object") return;
  const name = typeof data.name === "string" ? data.name : "";
  let args = {};
  if (typeof data.arguments === "string" && data.arguments !== "") {
    try {
      args = JSON.parse(data.arguments);
    } catch {
      args = {};
    }
  } else if (data.arguments !== null && typeof data.arguments === "object") {
    args = data.arguments;
  }
  if (args === null || typeof args !== "object") return;
  if (WRITE_TOOL_NAMES.has(name)) {
    for (const key of ARTIFACT_ARG_KEYS) {
      const value = args[key];
      if (typeof value === "string" && value !== "") sink.push(value);
    }
    if (Array.isArray(args.edits)) {
      for (const edit of args.edits) {
        if (edit === null || typeof edit !== "object") continue;
        for (const key of ARTIFACT_ARG_KEYS) {
          if (typeof edit[key] === "string" && edit[key] !== "") sink.push(edit[key]);
        }
      }
    }
  } else if (CODE_TOOL_NAMES.has(name)) {
    const code = typeof args.code === "string" ? args.code : typeof args.source === "string" ? args.source : "";
    if (code !== "") scanCodeForWrites(code, sink);
  }
}

/** Recover the session header from the first log record, when no live record exists. */
function headerFromLines(lines) {
  for (const line of lines) {
    if (!line.startsWith('{"type":"session"')) continue;
    try {
      const record = JSON.parse(line);
      const header = { id: record.id, version: record.version };
      if (typeof record.cwd === "string") header.cwd = record.cwd;
      if (typeof record.createdAt === "number") header.createdAt = record.createdAt;
      else if (typeof record.time === "number") header.createdAt = record.time;
      if (typeof record.parentSession === "string") header.parentSession = record.parentSession;
      if (record.isSubagentSource === true) header.origin = "subagent";
      return header;
    } catch {
      return null;
    }
  }
  return null;
}

/** Extract attachment references and written paths from JSONL records. */
function extractFacts(lines) {
  const attachments = new Map();
  const artifacts = [];
  for (const line of lines) {
    if (line.length < 2) continue;
    const hasAttachment = line.includes('"attachmentId"');
    const hasToolCall = line.includes('"tool/call"');
    if (!hasAttachment && !hasToolCall) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }
    if (hasAttachment) collectAttachmentRefs(record, attachments);
    if (hasToolCall && record && record.type === "tool/call") collectArtifactArgs(record.data, artifacts);
  }
  return { attachments, artifacts };
}

class SessionDeleteService {
  constructor(ctx) {
    this.ctx = ctx;
    this.typertRemote = Object.freeze({
      service: this,
      serviceKey: "sessionDelete",
      namespace: "sessionDelete",
    });
  }

  /** Resolve the session storage root: explicit config, then the live backend, then DSH_HOME. */
  resolveRoot() {
    const config = runtime.config;
    if (config.sessionsRoot) return config.sessionsRoot;
    const persistence = this.ctx.get("sessionPersistence");
    if (persistence && typeof persistence.root === "string" && persistence.root !== "") {
      return persistence.root;
    }
    if (process.env.DSH_HOME) return join(process.env.DSH_HOME, "sessions");
    const home = process.env.USERPROFILE || process.env.HOME || "";
    return home === "" ? "" : join(home, ".dsh", "sessions");
  }

  /** The DSH home that owns sessions, projection caches and attachments. */
  resolveHome() {
    if (typeof process.env.DSH_HOME === "string" && process.env.DSH_HOME !== "") return process.env.DSH_HOME;
    const root = this.resolveRoot();
    return root === "" ? "" : dirname(resolve(root));
  }

  /** Read a live Agent without requiring the service. */
  liveAgent(sessionId) {
    const agents = this.ctx.get("agents");
    if (agents === undefined || typeof agents.get !== "function") return undefined;
    return agents.get(sessionId);
  }

  /**
   * Stop one active session instead of refusing to delete it. Cancels the
   * running turn (when there is one), then archives with `stopActivity` —
   * the durable archive set gates every future wake while the stop
   * providers cancel subagents, jobs and schedules. Returns whether this
   * call archived the session (so a failed deletion can roll it back).
   */
  async stopLiveSession(sessionId) {
    const agent = this.liveAgent(sessionId);
    if (agent !== undefined && agent.status === "running" && typeof agent.cancel === "function") {
      try {
        agent.cancel({ kind: "user" });
      } catch {}
    }
    const registry = this.ctx.get("workspaceRegistry");
    if (registry === undefined || typeof registry.archiveSession !== "function") return false;
    const archived = Array.isArray(registry.archivedSessionIds) ? registry.archivedSessionIds : [];
    if (archived.includes(sessionId)) return false;
    try {
      await registry.archiveSession(sessionId, { stopActivity: true });
      return true;
    } catch {
      return false;
    }
  }

  /** Wait until the stopped Agent leaves `running`, then give the writer a moment to drain. */
  async waitForQuiet(sessionId, signal) {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      signal?.throwIfAborted?.();
      const agent = this.liveAgent(sessionId);
      if (agent === undefined || agent.status !== "running") break;
      await delay(100);
    }
    await delay(150);
  }

  /** Undo the archive an earlier step wrote, so a failed deletion leaves the row visible. */
  async restoreArchive(sessionId) {
    const registry = this.ctx.get("workspaceRegistry");
    if (registry === undefined || typeof registry.unarchiveSession !== "function") return;
    try {
      await registry.unarchiveSession(sessionId);
    } catch {}
  }

  /** Drop the session from workspace accounting now that its files are gone. */
  async detachFromWorkspaces(sessionId) {
    const registry = this.ctx.get("workspaceRegistry");
    if (registry === undefined || typeof registry.list !== "function") return;
    for (const entity of registry.list()) {
      try {
        if (!entity || !Array.isArray(entity.sessionIds) || !entity.sessionIds.includes(sessionId)) continue;
        if (typeof entity.detachSession === "function") await entity.detachSession(sessionId);
      } catch {}
    }
  }

  /** Drop stale archive/pin references so no gate points at a removed session. */
  async clearRegistryRefs(sessionId) {
    const registry = this.ctx.get("workspaceRegistry");
    if (registry === undefined) return;
    const archived = Array.isArray(registry.archivedSessionIds) ? registry.archivedSessionIds : [];
    if (archived.includes(sessionId) && typeof registry.unarchiveSession === "function") {
      try {
        await registry.unarchiveSession(sessionId);
      } catch {}
    }
    const pinned = Array.isArray(registry.pinnedSessionIds) ? registry.pinnedSessionIds : [];
    if (pinned.includes(sessionId) && typeof registry.unpinSession === "function") {
      try {
        await registry.unpinSession(sessionId);
      } catch {}
    }
  }

  /** Every stored session directory under the root, keyed by the id it encodes. */
  async scanSessionDirs(root) {
    const found = new Map();
    let projects = [];
    try {
      projects = await readdir(root, { withFileTypes: true });
    } catch {
      return found;
    }
    for (const project of projects) {
      if (!project.isDirectory()) continue;
      const projectDir = join(root, project.name);
      let entries = [];
      try {
        entries = await readdir(projectDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const sessionDir = join(projectDir, entry.name);
        let files = [];
        try {
          files = await readdir(sessionDir);
        } catch {
          continue;
        }
        const logName = files.find((name) => name.startsWith("session") && (name.endsWith(".jsonl.zstd") || name.endsWith(".jsonl")));
        if (logName === undefined) continue;
        found.set(decodeSegment(entry.name), { projectDir, sessionDir, logFile: join(sessionDir, logName) });
      }
    }
    return found;
  }

  /** Read a session's raw JSONL records: fast raw frames first, backend replay otherwise. */
  async readSessionLines(sessionId, dirInfo, signal) {
    if (dirInfo !== undefined && dirInfo.logFile !== undefined) {
      if (!dirInfo.logFile.endsWith(".zstd") || ZSTD_AVAILABLE) {
        try {
          const text = await readLogText(dirInfo.logFile);
          if (text !== "") return { lines: text.split("\n"), source: "log" };
        } catch {}
      }
    }
    const query = this.ctx.get("sessionQuery");
    if (query === undefined || typeof query.readSession !== "function") return { lines: [], source: "none" };
    try {
      const snapshot = await query.readSession(sessionId);
      const lines = Array.isArray(snapshot?.events) ? snapshot.events.map((event) => JSON.stringify(event)) : [];
      return { lines, source: "query" };
    } catch {
      return { lines: [], source: "none" };
    }
  }

  /** The blob path for one attachment reference, through the service when possible. */
  resolveAttachmentPath(ref, hex, objectsRoot) {
    const attachments = this.ctx.get("attachments");
    if (attachments !== undefined && ref !== null && typeof ref === "object") {
      try {
        if (typeof ref.mediaType === "string" && typeof attachments.imageHostPath === "function") {
          const path = attachments.imageHostPath(ref);
          if (typeof path === "string" && path !== "") return path;
        }
      } catch {}
      try {
        if (typeof attachments.fileHostPath === "function") {
          const path = attachments.fileHostPath(ref);
          if (typeof path === "string" && path !== "") return path;
        }
      } catch {}
    }
    if (objectsRoot === "") return "";
    return join(objectsRoot, hex.slice(0, 2), hex);
  }

  /** Roots whose contents are never treated as session artifacts. */
  deniedArtifactRoots(root, home) {
    const denied = [home, root, tmpdir()];
    for (const key of ["SystemRoot", "ProgramFiles", "ProgramFiles(x86)", "ProgramData", "windir"]) {
      const value = process.env[key];
      if (typeof value === "string" && value !== "") denied.push(value);
    }
    if (typeof process.execPath === "string" && process.execPath !== "") {
      const executableDir = dirname(process.execPath);
      denied.push(executableDir);
      denied.push(dirname(executableDir));
    }
    return denied.filter((value) => value !== "");
  }

  /** Accept only an existing regular file this session plausibly wrote. */
  acceptArtifact(rawPath, cwd, denied) {
    if (typeof rawPath !== "string") return null;
    let value = rawPath.trim();
    if (value.length < 3) return null;
    if (value.startsWith("~")) return null;
    if (/[$%{}*?<>|]/.test(value)) return null;
    const absolute = isAbsolute(value) ? resolve(value) : cwd !== "" ? resolve(cwd, value) : "";
    if (absolute === "") return null;
    for (const blocked of denied) {
      if (insidePath(blocked, absolute)) return null;
    }
    try {
      const info = statSync(absolute);
      if (!info.isFile()) return null;
      if (absolute.toLowerCase().endsWith(".jsonl.zstd")) return null;
      return absolute;
    } catch {
      return null;
    }
  }

  /** Ask the corpus whether a surviving session still references these blobs. */
  async findSharedAttachments(hexes, treeIds, dirs, signal) {
    const shared = new Map();
    const notes = [];
    const result = { shared, notes, inconclusive: false };
    if (hexes.length === 0) return result;
    const tree = new Set(treeIds);
    const query = this.ctx.get("sessionQuery");
    const candidates = hexes.slice(0, 12);
    result.inconclusive = hexes.length > candidates.length;
    let indexed = false;
    if (query !== undefined && typeof query.searchSessions === "function") {
      indexed = true;
      for (const hex of candidates) {
        signal?.throwIfAborted?.();
        try {
          const page = await query.searchSessions({ query: hex, limit: 8 }, { signal });
          const items = Array.isArray(page?.items) ? page.items : [];
          const others = [];
          for (const hit of items) {
            const id = hit?.header?.id ?? hit?.id;
            if (typeof id === "string" && !tree.has(id)) others.push(id);
          }
          if (others.length > 0) shared.set(hex, others);
        } catch {
          indexed = false;
          break;
        }
      }
      if (indexed) return result;
    }
    // Fallback: read the corpus directly and look for the hex bodies.
    const wanted = new Set(candidates);
    const scanned = { count: 0, skipped: 0 };
    for (const [id, info] of dirs) {
      if (tree.has(id) || wanted.size === 0) continue;
      if (scanned.count >= 60) {
        scanned.skipped += 1;
        continue;
      }
      signal?.throwIfAborted?.();
      let size = 0;
      try {
        size = (await stat(info.logFile)).size;
      } catch {
        continue;
      }
      if (size > 12 * 1024 * 1024) {
        scanned.skipped += 1;
        continue;
      }
      scanned.count += 1;
      let text = "";
      try {
        text = await readLogText(info.logFile);
      } catch {
        continue;
      }
      for (const hex of [...wanted]) {
        if (!text.includes(hex)) continue;
        const holders = shared.get(hex) ?? [];
        if (!holders.includes(id)) holders.push(id);
        shared.set(hex, holders);
        wanted.delete(hex);
      }
    }
    if (scanned.skipped > 0) {
      notes.push(`附件共用检测扫描了 ${scanned.count} 个会话，跳过了 ${scanned.skipped} 个（过大或超出上限）。`);
    }
    return result;
  }

  /** Plan every resource this session (and its subagent descendants) left behind. */
  async buildPlan(sessionId, signal) {
    signal?.throwIfAborted?.();
    const root = this.resolveRoot();
    if (root === "") throw remoteError("session-delete/root-unavailable", "Could not resolve the session storage root.");
    const home = this.resolveHome();
    const query = this.ctx.get("sessionQuery");
    const persistence = this.ctx.get("sessionPersistence");
    if (query === undefined && persistence === undefined) {
      throw remoteError("session-delete/persistence-unavailable", "Session storage is unavailable in this profile.");
    }

    let records = [];
    if (query !== undefined && typeof query.listSessions === "function") {
      records = await query.listSessions(signal);
    } else if (persistence !== undefined && typeof persistence.list === "function") {
      const listed = await persistence.list();
      records = listed.map((entry) => (entry && entry.header !== undefined ? entry : { header: entry, live: false, persisted: true }));
    }
    const byId = new Map();
    for (const record of records) {
      const id = record?.header?.id;
      if (typeof id === "string") byId.set(id, record);
    }
    // The on-disk scan is the authority for "does this session exist": the live
    // record list can lag behind a file that was just written.
    const dirs = await this.scanSessionDirs(root);
    if (!byId.has(sessionId) && !dirs.has(sessionId)) {
      let known = false;
      try {
        if (persistence !== undefined && typeof persistence.stat === "function") {
          known = (await persistence.stat(sessionId)) !== undefined;
        }
      } catch {}
      if (!known) {
        throw remoteError("session-delete/not-found", `No stored session named "${sessionId}".`, { sessionId });
      }
    }

    // The whole descendant tree travels with the session that was picked.
    const treeIds = [];
    const seen = new Set();
    const queue = [sessionId];
    while (queue.length > 0) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      treeIds.push(id);
      for (const record of byId.values()) {
        if (record?.header?.parentSession === id) queue.push(record.header.id);
      }
    }

    const titles = new Map();
    if (query !== undefined && typeof query.readTitleSnapshots === "function") {
      try {
        const folded = await query.readTitleSnapshots(treeIds, signal);
        for (const result of folded) {
          if (result?.status !== "fulfilled") continue;
          const title = result.value?.title?.title;
          if (typeof title === "string" && title !== "") titles.set(result.sessionId, title);
        }
      } catch {}
    }

    const notes = [];
    const sessions = [];
    const attachmentRefs = new Map();
    const artifactPaths = new Map();
    const denied = this.deniedArtifactRoots(root, home);

    for (const id of treeIds) {
      signal?.throwIfAborted?.();
      const record = byId.get(id);
      const dirInfo = dirs.get(id);
      if (dirInfo === undefined) notes.push(`找不到会话 ${id} 的存储目录（可能已删除）。`);
      const facts = await this.readSessionLines(id, dirInfo, signal);
      const header = record?.header ?? headerFromLines(facts.lines) ?? { id };
      const extracted = extractFacts(facts.lines);
      for (const [hex, ref] of extracted.attachments) {
        if (!attachmentRefs.has(hex)) attachmentRefs.set(hex, ref);
      }
      const cwd = typeof header.cwd === "string" ? header.cwd : "";
      for (const candidate of extracted.artifacts) {
        const accepted = this.acceptArtifact(candidate, cwd, denied);
        if (accepted === null) continue;
        if (!artifactPaths.has(accepted)) artifactPaths.set(accepted, id);
      }
      sessions.push({
        id,
        title: titles.get(id) ?? "",
        cwd,
        createdAt: typeof header.createdAt === "number" ? header.createdAt : 0,
        isSubagent: header.origin === "subagent" || typeof header.parentSession === "string",
        live: record?.live === true || this.liveAgent(id) !== undefined,
        header,
        dir: dirInfo,
        factsSource: facts.source,
        hasInheritedHistory: typeof header.parentSession === "string",
      });
    }

    if (treeIds.length > 1) {
      notes.push(`包含 ${treeIds.length - 1} 个子代理会话，会一并删除。`);
    }
    if (sessions.some((item) => item.factsSource === "log")) {
      notes.push("产物清单来自会话日志中的写入调用（write / edit 以及 run_code 内的写入调用）；通过 pwsh 命令写入的文件不在清单中。");
    }
    if (sessions.some((item) => item.live)) {
      notes.push("其中有会话仍在运行或已打开，删除前会先停止并归档。");
    }

    // Projection cache entries (one small JSON per session).
    const cacheItems = [];
    const cacheRoot = home === "" ? "" : join(home, "storages", "session_projcache", "sessions");
    if (cacheRoot !== "" && existsSync(cacheRoot)) {
      for (const id of treeIds) {
        const names = new Set([id, id.replace(/^session-/, "")]);
        for (const name of names) {
          const file = join(cacheRoot, `${name}.json`);
          if (!existsSync(file)) continue;
          const info = await measure(file);
          cacheItems.push({ path: file, bytes: info.bytes, kind: "file" });
        }
      }
    }

    // Temporary spill directories: %TEMP%/dsh-spill-*/session-<id12>.
    const spillItems = [];
    const spillKeys = new Map();
    for (const id of treeIds) spillKeys.set(id.replace(/^session-/, "").slice(0, 12), id);
    let spillRoots = [];
    try {
      spillRoots = (await readdir(tmpdir(), { withFileTypes: true })).filter((entry) => entry.isDirectory() && entry.name.startsWith("dsh-spill-"));
    } catch {
      spillRoots = [];
    }
    for (const spillRoot of spillRoots) {
      const rootPath = join(tmpdir(), spillRoot.name);
      let children = [];
      try {
        children = await readdir(rootPath, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const child of children) {
        if (!child.isDirectory() || !child.name.startsWith("session-")) continue;
        const key = child.name.slice("session-".length, "session-".length + 12);
        const owner = spillKeys.get(key);
        if (owner === undefined) continue;
        const path = join(rootPath, child.name);
        const info = await measure(path);
        spillItems.push({ path, bytes: info.bytes, kind: "dir", sessionId: owner });
      }
    }

    // Attachment blobs referenced by this tree.
    const objectsRoot = home === "" ? "" : join(home, "attachments", "v1", "objects");
    const attachmentItems = [];
    const hexList = [...attachmentRefs.keys()];
    for (const hex of hexList) {
      const path = this.resolveAttachmentPath(attachmentRefs.get(hex), hex, objectsRoot);
      if (path === "" || !existsSync(path)) continue;
      const info = await measure(path);
      attachmentItems.push({ path, bytes: info.bytes, kind: "file", hex });
    }
    const shared = await this.findSharedAttachments(hexList, treeIds, dirs, signal);
    notes.push(...shared.notes);
    const sharedKept = [];
    const removableAttachments = [];
    for (const item of attachmentItems) {
      const holders = shared.shared.get(item.hex);
      if (Array.isArray(holders) && holders.some((id) => !seen.has(id))) {
        sharedKept.push({ path: item.path, bytes: item.bytes, hex: item.hex, sessions: holders });
      } else {
        removableAttachments.push(item);
      }
    }
    if (sharedKept.length > 0) {
      notes.push(`${sharedKept.length} 个附件仍被其他会话引用，删除时会保留（备份中仍会包含它们）。`);
    }
    if (shared.inconclusive === true) {
      notes.push("附件较多，只对前 12 个做了跨会话共用检测。");
    }

    const sessionItems = [];
    for (const item of sessions) {
      if (item.dir === undefined) continue;
      const info = await measure(item.dir.sessionDir);
      sessionItems.push({ path: item.dir.sessionDir, bytes: info.bytes, kind: "dir", sessionId: item.id });
    }

    const artifactItems = [];
    for (const [path, owner] of artifactPaths) {
      const info = await measure(path);
      artifactItems.push({ path, bytes: info.bytes, kind: "file", sessionId: owner });
    }

    const groups = {
      session: sessionItems,
      cache: cacheItems,
      attachments: removableAttachments,
      spill: spillItems,
      artifacts: artifactItems,
    };

    return {
      sessionId,
      root,
      home,
      sessions,
      treeIds,
      groups,
      sharedKept,
      notes,
      objectsRoot,
    };  }

  /** Total bytes and counts for one group list. */
  summarize(items) {
    let bytes = 0;
    for (const item of items) bytes += item.bytes;
    return { count: items.length, bytes };
  }

  /** The confirmation preview: what would be removed, without touching anything. */
  async inspect(sessionId, signal) {
    signal?.throwIfAborted?.();
    if (typeof sessionId !== "string" || sessionId.length === 0) {
      throw remoteError("session-delete/invalid-request", "inspect requires a session id");
    }
    const plan = await this.buildPlan(sessionId, signal);
    const primary = plan.sessions.find((item) => item.id === sessionId);
    const limit = 200;
    const groups = GROUPS.map((key) => {
      const items = plan.groups[key] ?? [];
      const summary = this.summarize(items);
      const slice = items.slice(0, limit).map((item) => ({ path: item.path, bytes: item.bytes, kind: item.kind }));
      return {
        key,
        count: summary.count,
        bytes: summary.bytes,
        items: slice,
        truncated: items.length > slice.length,
      };
    });
    const root = plan.root;
    return {
      session: {
        id: sessionId,
        title: primary?.title ?? "",
        cwd: primary?.cwd ?? "",
        live: primary?.live === true,
      },
      tree: plan.sessions.map((item) => ({
        id: item.id,
        title: item.title,
        cwd: item.cwd,
        isSubagent: item.isSubagent,
        live: item.live,
      })),
      groups,
      sharedKept: plan.sharedKept.map((item) => ({ path: item.path, bytes: item.bytes, hex: item.hex })),
      notes: plan.notes,
      resolvedRoot: root,
      defaultDestination: defaultDestination(root),
    };
  }

  /** Remove the session directory, retrying a transiently held artifact. */
  async removeSessionDir(sessionDir) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (attempt > 0) await delay(250);
      try {
        await rm(sessionDir, { recursive: true, force: false });
        return;
      } catch (error) {
        if (error && error.code === "ENOENT") return;
        if (!isBusyError(error)) throw error;
      }
    }
    throw remoteError("session-delete/session-live", "The session files are still in use; try again in a moment.", {});
  }

  /** Copy one planned item into the backup tree. */
  async copyItem(item, target, records, category) {
    try {
      if (item.kind === "dir") {
        await cp(item.path, target, { recursive: true, force: true });
      } else {
        await mkdir(dirname(target), { recursive: true });
        await cp(item.path, target, { force: true });
      }
      records.items.push({ category, source: item.path, backup: target, bytes: item.bytes, kind: item.kind });
      return item.bytes;
    } catch (error) {
      records.errors.push({ path: item.path, message: error && error.message ? error.message : String(error) });
      return 0;
    }
  }

  /** A stable, readable relative backup path for one workspace artifact. */
  backupPathForArtifact(absolute) {
    const segments = absolute.split(/[\\/]+/).filter((value) => value !== "");
    let drive = "root";
    if (segments.length > 0 && /^[A-Za-z]:$/.test(segments[0])) {
      drive = segments.shift().slice(0, 1).toUpperCase();
    }
    return join("workspace", drive, ...segments.map((segment) => encodeSegment(segment)));
  }

  /**
   * Copy everything the plan would remove into `<destination>/<id>-<stamp>/`,
   * writing a manifest and a restore note. Fails before any deletion happens.
   */
  async writeBackup(plan, destination, keys, signal) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const target = join(destination, `${encodeSegment(plan.sessionId)}-${stamp}`);
    await mkdir(target, { recursive: true });
    const records = { items: [], errors: [] };
    const categories = GROUPS.filter((key) => keys.includes(key));
    let bytes = 0;

    for (const category of categories) {
      signal?.throwIfAborted?.();
      for (const item of plan.groups[category] ?? []) {
        let targetPath;
        if (category === "session") {
          const session = plan.sessions.find((entry) => entry.id === item.sessionId);
          const projectName = session?.dir?.projectDir.split(/[\\/]/).pop() ?? "_project";
          targetPath = join(target, "sessions", encodeSegment(projectName), encodeSegment(item.sessionId));
        } else if (category === "cache") {
          targetPath = join(target, "projcache", item.path.split(/[\\/]/).pop());
        } else if (category === "attachments") {
          const name = item.path.split(/[\\/]/).pop();
          targetPath = join(target, "attachments", name.slice(0, 2), name);
        } else if (category === "spill") {
          targetPath = join(target, "spill", encodeSegment(item.sessionId ?? "unknown"), item.path.split(/[\\/]/).pop());
        } else {
          targetPath = join(target, this.backupPathForArtifact(item.path));
        }
        bytes += await this.copyItem(item, targetPath, records, category);
      }
    }
    // Shared blobs survive the deletion, but the backup still carries a copy so
    // one restore directory holds everything the session used.
    if (keys.includes("attachments")) {
      for (const item of plan.sharedKept) {
        const name = item.path.split(/[\\/]/).pop();
        const targetPath = join(target, "attachments-shared", name.slice(0, 2), name);
        bytes += await this.copyItem({ path: item.path, kind: "file", bytes: item.bytes }, targetPath, records, "attachment-shared");
      }
    }

    const manifest = {
      plugin: PACKAGE_NAME,
      version: PLUGIN_VERSION,
      createdAt: new Date().toISOString(),
      backupKeys: categories,
      sessions: plan.sessions.map((item) => ({
        id: item.id,
        title: item.title,
        cwd: item.cwd,
        isSubagent: item.isSubagent,
        createdAt: item.createdAt,
      })),
      items: records.items,
      keptSharedAttachments: plan.sharedKept.map((item) => ({ hex: item.hex, path: item.path, bytes: item.bytes })),
      notes: plan.notes,
      errors: records.errors,
      bytes,
    };
    await writeFile(join(target, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

    const restore = [
      "# 会话备份 / Session backup",
      "",
      `- 插件：${PACKAGE_NAME} ${PLUGIN_VERSION}`,
      `- 时间：${manifest.createdAt}`,
      `- 范围：${categories.join(", ")}`,
      `- 主会话：${plan.sessionId}`,
      `- 条目：${records.items.length} 个，共 ${bytes} 字节`,
      "",
      "## 目录结构",
      "",
      "- `sessions/<项目目录>/<会话目录>/` — 会话日志（原样复制，可直接放回会话存储根目录）",
      "- `projcache/` — 会话投影缓存 JSON（放回 `<DSH_HOME>/storages/session_projcache/sessions/`）",
      "- `attachments/<前两位>/<sha256>` — 附件对象（放回 `<DSH_HOME>/attachments/v1/objects/<前两位>/`）",
      "- `spill/<会话>/` — `%TEMP%` 下的临时溢出文件",
      "- `workspace/<盘符>/<原路径>` — 会话写入的工作区产物（按绝对路径镜像）",
      "",
      "## 恢复",
      "",
      "1. 把 `sessions/` 下的会话目录复制回会话存储根目录对应的项目目录（目录名保持一致）。",
      "2. 把 `projcache/` 下的 JSON 复制回投影缓存目录。",
      "3. 把 `attachments/` 下的对象复制回附件对象目录。",
      "4. 把 `workspace/` 下的文件复制回其镜像出的原始绝对路径。",
      "5. 重启会话列表（刷新界面）即可看到恢复的会话。",
      "",
      "`manifest.json` 记录了每个被移动条目的原始绝对路径，可用于脚本化恢复。",
      "",
    ].join("\n");
    await writeFile(join(target, "RESTORE.md"), restore, "utf8");

    if (records.errors.length > 0) {
      throw remoteError("session-delete/backup-failed", "The backup could not copy every file; nothing was deleted.", {
        backupPath: target,
        errors: records.errors,
      });
    }
    return { path: target, bytes, count: records.items.length };
  }

  /** Delete every selected group from one plan, collecting per-item failures. */
  async removePlan(plan, scope, signal) {
    const errors = [];
    const removed = { session: 0, cache: 0, attachments: 0, spill: 0, artifacts: 0 };
    let bytes = 0;

    if (scope.session) {
      for (const item of plan.groups.session) {
        signal?.throwIfAborted?.();
        await this.removeSessionDir(item.path);
        removed.session += 1;
        bytes += item.bytes;
      }
      const projectDirs = new Set(plan.sessions.map((item) => item.dir?.projectDir).filter((value) => typeof value === "string"));
      for (const projectDir of projectDirs) {
        try {
          await rmdir(projectDir);
        } catch {}
      }
    }

    for (const key of ["cache", "spill", "attachments", "artifacts"]) {
      if (!scope[key]) continue;
      for (const item of plan.groups[key] ?? []) {
        signal?.throwIfAborted?.();
        try {
          await rm(item.path, { recursive: true, force: true });
          removed[key] += 1;
          bytes += item.bytes;
        } catch (error) {
          errors.push({ path: item.path, message: error && error.message ? error.message : String(error) });
        }
      }
    }

    return { removed, bytes, errors };
  }

  /**
   * Delete a session and everything it left behind. Stops a live session
   * first, backs the planned files up outside session storage when enabled,
   * then removes them and announces the removal to the connected UI.
   */
  async deleteSession(sessionId, options, signal) {
    signal?.throwIfAborted?.();
    if (typeof sessionId !== "string" || sessionId.length === 0) {
      throw remoteError("session-delete/invalid-request", "deleteSession requires a session id");
    }
    const config = runtime.config;
    const opts = typeof options === "object" && options !== null ? options : {};
    const scope = opts.deleteKeys !== undefined
      ? scopeFromKeys(normalizeKeys(opts.deleteKeys, []) ?? GROUPS)
      : resolveDeleteScope(opts.delete, config.delete);
    if (!GROUPS.some((key) => scope[key])) {
      throw remoteError("session-delete/invalid-request", "Select at least one thing to delete.", {});
    }

    // Backup is its own axis: it can cover more, less, or the same categories
    // as the deletion, so the two checklists never fight each other.
    const backupKeys = resolveBackupKeys(opts, config.backup.keys);
    const backupWanted = opts.backup === undefined ? config.backup.enabled : opts.backup === true;
    const backupEnabled = backupWanted && backupKeys.length > 0;
    const requestedDestination = typeof opts.destination === "string" && opts.destination !== ""
      ? opts.destination.trim()
      : config.backup.destination;

    const plan = await this.buildPlan(sessionId, signal);
    const destination = requestedDestination !== "" ? requestedDestination : defaultDestination(plan.root);
    // Refuse before touching anything: a backup inside session storage breaks
    // the session store, so the check runs before the stop/archive step too.
    if (backupEnabled) assertSafeDestination(plan.root, destination);

    const archived = [];
    for (const item of plan.sessions) {
      if (this.liveAgent(item.id) === undefined) continue;
      if (await this.stopLiveSession(item.id)) archived.push(item.id);
      await this.waitForQuiet(item.id, signal);
    }

    try {
      const backup = backupEnabled ? await this.writeBackup(plan, destination, backupKeys, signal) : null;
      const outcome = await this.removePlan(plan, scope, signal);
      for (const item of plan.sessions) {
        await this.detachFromWorkspaces(item.id);
        await this.clearRegistryRefs(item.id);
        this.ctx.emit("api-session/removed", item.id);
      }
      const notes = [...plan.notes];
      const keptShared = plan.sharedKept.map((item) => ({ path: item.path, hex: item.hex, bytes: item.bytes }));
      if (keptShared.length > 0 && scope.attachments) {
        notes.push(`${keptShared.length} 个附件因仍被其他会话引用而保留。`);
      }
      return {
        deleted: true,
        backupPath: backup === null ? null : backup.path,
        backupBytes: backup === null ? 0 : backup.bytes,
        backupKeys: backupEnabled ? backupKeys : [],
        report: {
          sessions: plan.sessions.length,
          cache: outcome.removed.cache,
          attachments: outcome.removed.attachments,
          spill: outcome.removed.spill,
          artifacts: outcome.removed.artifacts,
          bytes: outcome.bytes,
        },
        keptSharedAttachments: keptShared,
        errors: outcome.errors,
        notes,
      };
    } catch (error) {
      for (const id of archived) await this.restoreArchive(id);
      throw error;
    }
  }

  /** Read the effective settings and the resolved session storage root. */
  async readConfig(signal) {
    signal?.throwIfAborted?.();
    const config = runtime.config;
    const root = this.resolveRoot();
    return {
      backup: {
        enabled: config.backup.enabled,
        keys: config.backup.keys === null ? null : [...config.backup.keys],
        destination: config.backup.destination,
      },
      delete: { ...config.delete },
      sessionsRoot: config.sessionsRoot,
      resolvedRoot: root,
      resolvedHome: this.resolveHome(),
      defaultDestination: defaultDestination(root),
    };
  }

  /** Persist settings through the profile configuration editor and the Loader. */
  async saveConfig(config, signal) {
    signal?.throwIfAborted?.();
    if (typeof config !== "object" || config === null) {
      throw remoteError("session-delete/invalid-request", "saveConfig requires a settings object");
    }
    const next = normalizeConfig(config);
    const root = this.resolveRoot();
    // Refuse to persist a destination that would corrupt session storage.
    if (next.backup.destination !== "") assertSafeDestination(root, next.backup.destination);
    const editor = this.ctx.get("configEditor");
    if (editor === undefined || typeof editor.edit !== "function" || typeof editor.entries !== "function") {
      throw remoteError("session-delete/config-unavailable", "The profile configuration editor is unavailable.");
    }
    const entry = editor.entries().find((candidate) => {
      if (candidate === undefined || candidate === null) return false;
      const options = candidate.options;
      if (options === undefined || options === null) return false;
      return options.name === PACKAGE_NAME
        || options.id === "session-delete"
        || options.id === "session-delete-v2"
        || options.id === "session-delete-v3"
        || options.id === "session-delete-v5";
    });
    if (entry === undefined) {
      throw remoteError("session-delete/config-unavailable", "The session-delete plugin row is not addressable in this profile.");
    }
    await editor.edit(entry, () => ({ ...next }));
    return {
      ...next,
      backup: { ...next.backup, keys: next.backup.keys === null ? null : [...next.backup.keys] },
      resolvedRoot: root,
      resolvedHome: this.resolveHome(),
      defaultDestination: defaultDestination(root),
    };
  }
}

// Publish the Remote method markers the API Gateway's source-mode discovery reads.
Object.defineProperty(SessionDeleteService.prototype, REMOTE_METHODS_KEY, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      Object.freeze({ method: "deleteSession", invocation: Object.freeze({ kind: "direct" }) }),
      Object.freeze({ method: "inspect", invocation: Object.freeze({ kind: "direct" }) }),
      Object.freeze({ method: "readConfig", invocation: Object.freeze({ kind: "direct" }) }),
      Object.freeze({ method: "saveConfig", invocation: Object.freeze({ kind: "direct" }) }),
    ]),
  }),
});

/** Host plugin body: refresh the config holder and provide the Remote service. */
export function apply(ctx, config) {
  runtime.config = normalizeConfig(config);
  ctx.provide("sessionDelete", new SessionDeleteService(ctx));
}
