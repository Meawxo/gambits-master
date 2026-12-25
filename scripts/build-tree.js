// Builds data/gambits/<id>.json from data/gambit-list.json and data/raw/stats.json.
// Usage: node scripts/build-tree.js [--min-n 20]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildTree, DEPTH } from "./lib.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const minIdx = process.argv.indexOf("--min-n");
const minN = minIdx > 0 ? Number(process.argv[minIdx + 1]) : 20;

const list = read("../data/gambit-list.json");
const { games, positions } = read("../data/raw/stats.json");
const dir = new URL("../data/gambits/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const g of list) {
  const tree = buildTree(g, positions, { depth: DEPTH, minN });
  tree.source = { games, minN };
  writeFileSync(new URL(`${g.id}.json`, dir), JSON.stringify(tree, null, 1) + "\n");
  console.log(`${g.id}: ${tree.games} games, ${Object.keys(tree.positions).length} positions`);
}
