import { readdir } from "node:fs/promises";
import { join } from "node:path";

// Read-only dry run against the real DSH data: no deletion, only plan building.
const HOME = "C:\\Users\\limengpia\\.dsh";
const SESSIONS = join(HOME, "sessions");

const provided = new Map();
const ctx = {
  get: (key) => services[key],
  provide: (key, value) => provided.set(key, value),
  emit: () => {},
  effect: () => {},
};
const services = {
  sessionPersistence: { root: SESSIONS },
  sessionQuery: {
    listSessions: async () => [],
    readTitleSnapshots: async () => [],
    searchSessions: async () => ({ items: [] }),
  },
  workspaceRegistry: { list: () => [], archivedSessionIds: [], pinnedSessionIds: [] },
  agents: { get: () => undefined },
};

process.env.DSH_HOME = HOME;
const module = await import("file:///C:/Users/limengpia/Documents/deepseek-harness/default-workspace/session-delete-bundle-v5/index.js");
module.apply(ctx, {});
const service = provided.get("sessionDelete");

const targets = ["session-b2f6f3fc-6f42-49dc-a9a6-ed1ebb2cf058", "session-da0f171d-6c34-45ca-831f-451615da8e24"];
for (const id of targets) {
  const started = Date.now();
  const preview = await service.inspect(id);
  console.log(`\n=== ${id} (${Date.now() - started}ms)`);
  console.log("  title:", JSON.stringify(preview.session.title), "cwd:", preview.session.cwd);
  for (const group of preview.groups) {
    console.log(`  ${group.key}: count=${group.count} bytes=${group.bytes}`);
    for (const item of group.items.slice(0, 4)) console.log(`      ${item.path}`);
  }
  console.log("  sharedKept:", preview.sharedKept.length);
  for (const note of preview.notes) console.log("  note:", note);
}

