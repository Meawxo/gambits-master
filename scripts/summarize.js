// Writes data/gambit-summary.json (per-bucket root results for every gambit) from data/gambits/.
// Run after build-tree. Used by the app's "best gambits for your rating" view.
// Usage: node scripts/summarize.js
import { readFileSync, writeFileSync } from "node:fs";
import { rootSummary } from "./lib.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const out = {};
for (const { id } of read("../data/gambit-list.json")) out[id] = rootSummary(read(`../data/gambits/${id}.json`));
writeFileSync(new URL("../data/gambit-summary.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(`${Object.keys(out).length} gambits summarised`);
