// Check of the result store's rule for a full store (web/storage.js), without a browser: a view prepared in the background
// may push out views prepared for other lists, never a result the visitor has looked at, and is not kept when that does
// not make room; a result the visitor needs pushes out prepared views first, then what was used longest ago.
// Usage: node checks/site/storage_rule.mjs
import crypto from "node:crypto";
import { settings } from "../../web/settings.js";
import { openResultStore } from "../../web/storage.js";

// The browser's Cache storage, as far as storage.js uses it.
const kept = new Map();
globalThis.location = { href: "http://localhost/" };
globalThis.caches = { open: async () => ({
  match: async (address) => (kept.has(String(address)) ? kept.get(String(address)).clone() : undefined),
  put: async (address, response) => { kept.set(String(address), response); },
  delete: async (address) => kept.delete(String(address.url || address)),
  keys: async () => [...kept.keys()].map((url) => ({ url })),
}) };
settings.resultStorageMegabytes = 10;
const megabytes = (count) => crypto.randomBytes(count * 1e6);          // random bytes do not shrink when packed
const pause = () => new Promise((resolve) => setTimeout(resolve, 5));
const store = await openResultStore("check", () => {});
let failed = 0;
const check = (name, passed, detail) => { console.log((passed ? "  ok      " : "  FAILED  ") + name + (detail ? "  (" + detail + ")" : "")); if (!passed) failed++; };
const names = () => ["seen-1", "seen-2", "A-1", "A-2", "B-1", "B-2", "seen-3"].filter((name) => store.has(name)).join(" ");

await store.write("seen-1", [megabytes(3)]); await pause();
await store.write("A-1", [megabytes(2)], "list A"); await pause();
await store.write("A-2", [megabytes(2)], "list A"); await pause();
check("below the ceiling everything is kept", names() === "seen-1 A-1 A-2", names());
const keptB1 = await store.write("B-1", [megabytes(4)], "list B"); await pause();
check("a prepared view pushes out the oldest view prepared for another list, not a result the visitor looked at", keptB1 && names() === "seen-1 A-2 B-1", names());
const keptB2 = await store.write("B-2", [megabytes(4)], "list B"); await pause();
check("a prepared view that only fits by removing the visitor's results or its own list's views is not kept, and nothing is removed for it", !keptB2 && names() === "seen-1 A-2 B-1", names());
await store.read("B-1", true); await pause();
const keptSeen = await store.write("seen-2", [megabytes(2)]);
check("a result the visitor needs pushes out prepared views first; a prepared view the visitor has looked at counts as theirs", keptSeen && names() === "seen-1 seen-2 B-1", names());
await pause();
await store.write("seen-3", [megabytes(3)]);
check("then the result used longest ago goes", names() === "seen-2 B-1 seen-3", names());
check("the store stays under its ceiling", store.usage().bytes <= 10e6, (store.usage().bytes / 1e6).toFixed(1) + " MB");
console.log(failed ? "FAILED" : "PASSED: the store keeps to its rule when it is full");
process.exit(failed ? 1 : 0);
