// Writes data/gambit-summary.json (per-bucket root results for every gambit) and data/gambit-traits.json
// (castling chances and material given, for the plan filters) from data/gambits/. Run after build-tree.
// Usage: node scripts/summarize.js
import { readFileSync, writeFileSync } from "node:fs";
import { gambitTraits, rootSummary } from "./lib.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const out = {}, traits = {};
for (const { id } of read("../data/gambit-list.json")) {
  const tree = read(`../data/gambits/${id}.json`);
  out[id] = rootSummary(tree);
  traits[id] = gambitTraits(tree);
}
writeFileSync(new URL("../data/gambit-summary.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
writeFileSync(new URL("../data/gambit-traits.json", import.meta.url), JSON.stringify(traits) + "\n");
console.log(`${Object.keys(out).length} gambits summarised`);
