import { mkdir, readFile, writeFile, rm, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = "C:\\Users\\limengpia\\Documents\\deepseek-harness\\default-workspace\\.sd5test";
const HOME = join(ROOT, "dshhome");
const SESSIONS = join(HOME, "sessions");
const PROJECT = join(SESSIONS, "--test-project--");
const SID = "session-aaaabbbb-cccc-dddd-eeee-ffff00001111";
const SDIR = join(PROJECT, SID);
const WORK = join(ROOT, "work");
const BACKUPS = join(ROOT, "backups");
const CACHE = join(HOME, "storages", "session_projcache", "sessions", `${SID.replace(/^session-/, "")}.json`);
const BLOB = join(HOME, "attachments", "v1", "objects", "ab");
const HEX = "ab" + "cd".repeat(31);
const BLOB_FILE = join(BLOB, HEX);

async function build() {
  await rm(ROOT, { recursive: true, force: true });
  await mkdir(SDIR, { recursive: true });
  await mkdir(join(HOME, "storages", "session_projcache", "sessions"), { recursive: true });
  await mkdir(BLOB, { recursive: true });
  await mkdir(WORK, { recursive: true });
  await mkdir(BACKUPS, { recursive: true });
  const lines = [
    { type: "session", version: 4, id: SID, cwd: WORK, createdAt: 1, isSeeded: false },
    {
      type: "user/message",
      seq: 1,
      time: 1,
      data: {
        role: "user",
        content: [
          { type: "image", attachment: { attachmentId: `sha256:${HEX}`, mediaType: "image/png", bytes: 4, width: 2, height: 2 } },
        ],
      },
    },
    {
      type: "tool/call",
      seq: 2,
      time: 2,
      data: { turn: 1, step: 1, callId: "c1", name: "write", arguments: JSON.stringify({ file_path: join(WORK, "artifact.txt"), content: "x" }) },
    },
    {
      type: "tool/call",
      seq: 3,
      time: 3,
      data: {
        turn: 1,
        step: 1,
        callId: "c2",
        name: "run_code",
        arguments: JSON.stringify({ code: `await tools.write({ file_path: '${join(WORK, "artifact2.txt")}', content: 'y' });` }),
      },
    },
  ];
  await writeFile(join(SDIR, "session.v4.jsonl"), lines.map((line) => JSON.stringify(line)).join("\n") + "\n", "utf8");
  await writeFile(CACHE, "{\"seed\":1}\n", "utf8");
  await writeFile(BLOB_FILE, Buffer.from([1, 2, 3, 4]));
  await writeFile(join(WORK, "artifact.txt"), "hello\n", "utf8");
  await writeFile(join(WORK, "artifact2.txt"), "world\n", "utf8");
}

const services = {
  sessionPersistence: { root: SESSIONS, stat: async () => ({ header: { id: SID } }), list: async () => [] },
  sessionQuery: {
    listSessions: async () => [
      { header: { version: 4, id: SID, createdAt: 1, cwd: WORK, isSeeded: false }, live: false, persisted: true },
    ],
    readTitleSnapshots: async () => [],
    searchSessions: async () => ({ items: [] }),
  },
  workspaceRegistry: { list: () => [], archivedSessionIds: [], pinnedSessionIds: [] },
  agents: { get: () => undefined },
};
const provided = new Map();
const ctx = {
  get: (key) => services[key],
  provide: (key, value) => provided.set(key, value),
  emit: () => {},
  effect: () => {},
};

process.env.DSH_HOME = HOME;

const module = await import("file:///C:/Users/limengpia/Documents/deepseek-harness/default-workspace/session-delete-bundle-v5/index.js");
module.apply(ctx, { backup: { enabled: true, keys: null, destination: "" }, delete: {}, sessionsRoot: "" });
const service = provided.get("sessionDelete");
if (service === undefined) throw new Error("service not provided");

// --- Scenario 1: the two axes differ -----------------------------------------
// Back up session/cache/attachments, delete only session/artifacts.
await build();
const preview = await service.inspect(SID);
console.log("PREVIEW groups:", preview.groups.map((group) => `${group.key}=${group.count}/${group.bytes}B`).join(" "));

const settings = await service.readConfig();
console.log("SETTINGS backup:", JSON.stringify(settings.backup));

let refused = false;
try {
  await service.deleteSession(SID, { backup: true, destination: join(SESSIONS, "inside") });
} catch (error) {
  refused = error.code === "session-delete/invalid-destination";
}
console.log("REFUSED inside-root destination:", refused);

const first = await service.deleteSession(SID, {
  destination: BACKUPS,
  deleteKeys: ["session", "artifacts"],
  backupKeys: ["session", "cache", "attachments"],
});
console.log("CASE1 result:", JSON.stringify({ backupKeys: first.backupKeys, backupPath: first.backupPath, report: first.report, errors: first.errors }));
console.log("CASE1 session dir gone:", existsSync(SDIR) === false);
console.log("CASE1 project dir gone:", existsSync(PROJECT) === false);
console.log("CASE1 artifacts gone:", existsSync(join(WORK, "artifact.txt")) === false, existsSync(join(WORK, "artifact2.txt")) === false);
console.log("CASE1 cache KEPT (not deleted):", existsSync(CACHE));
console.log("CASE1 attachment KEPT (not deleted):", existsSync(BLOB_FILE));
{
  const manifest = JSON.parse(await readFile(join(first.backupPath, "manifest.json"), "utf8"));
  console.log("CASE1 manifest backupKeys:", JSON.stringify(manifest.backupKeys));
  console.log("CASE1 manifest items:", manifest.items.map((item) => item.category).join(" | "));
  const tree = await readdir(first.backupPath, { recursive: true });
  console.log("CASE1 backup tree:", tree.filter((entry) => !entry.includes("\\")).join(" | "));
  console.log("CASE1 backup has cache copy:", tree.some((entry) => entry.startsWith("projcache")));
  console.log("CASE1 backup has artifact copy:", tree.some((entry) => entry.startsWith("workspace")));
  console.log("CASE1 RESTORE.md:", existsSync(join(first.backupPath, "RESTORE.md")));
}

// --- Scenario 2: delete everything, no backup --------------------------------
await build();
const second = await service.deleteSession(SID, {
  destination: BACKUPS,
  deleteKeys: ["session", "cache", "attachments", "spill", "artifacts"],
  backupKeys: [],
});
console.log("CASE2 result:", JSON.stringify({ backupKeys: second.backupKeys, backupPath: second.backupPath, report: second.report, errors: second.errors }));
console.log("CASE2 everything gone:",
  existsSync(SDIR) === false,
  existsSync(PROJECT) === false,
  existsSync(CACHE) === false,
  existsSync(BLOB_FILE) === false,
  existsSync(join(WORK, "artifact.txt")) === false,
  existsSync(join(WORK, "artifact2.txt")) === false);
