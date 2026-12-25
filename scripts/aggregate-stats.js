// Streams a Lichess PGN dump and counts moves/results per tree position and rating bucket.
// Usage: node scripts/aggregate-stats.js <file.pgn | file.pgn.zst | -> [--max-games N]
// Example (first 2M games, no full download):
//   curl -s https://database.lichess.org/standard/lichess_db_standard_rated_2026-11.pgn.zst \
//     | zstd -dc | node scripts/aggregate-stats.js - --max-games 2000000
// Writes data/raw/stats.json. Never holds the whole dump in memory.
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";
import { countGame, fenKey, movetextToSans, DEPTH } from "./lib.js";

const [input = "-"] = process.argv.slice(2).filter((a) => !a.startsWith("--") && !/^\d+$/.test(a));
const maxIdx = process.argv.indexOf("--max-games");
const maxGames = maxIdx > 0 ? Number(process.argv[maxIdx + 1]) : Infinity;

const list = JSON.parse(readFileSync(new URL("../data/gambit-list.json", import.meta.url), "utf8"));
const roots = list.map((g) => g.root);
const stats = new Map();
for (const root of roots) {
  const c = new Chess();
  for (const san of root) c.move(san);
  stats.set(fenKey(c.fen()), {});
}

const stream =
  input === "-" ? process.stdin
  : input.endsWith(".zst") ? spawn("zstd", ["-dc", input]).stdout
  : createReadStream(input);

let games = 0, used = 0, headers = {};
const opts = { depth: DEPTH, minSeen: 3 };
for await (const line of createInterface({ input: stream, crlfDelay: Infinity })) {
  if (line.startsWith("[")) {
    const m = /^\[(\w+) "(.*)"\]$/.exec(line);
    if (m) headers[m[1]] = m[2];
    continue;
  }
  if (!line.trim()) continue;
  // movetext line: one game per line in Lichess dumps
  const w = Number(headers.WhiteElo), b = Number(headers.BlackElo), result = headers.Result;
  if (w && b && ["1-0", "0-1", "1/2-1/2"].includes(result)) {
    countGame(stats, roots, movetextToSans(line), (w + b) / 2, result, opts);
    used++;
  }
  headers = {};
  if (++games % 100000 === 0) console.error(`${games} games, ${stats.size} positions`);
  if (games >= maxGames) break;
}
if (stream !== process.stdin) stream.destroy();

const out = new URL("../data/raw/stats.json", import.meta.url);
writeFileSync(out, JSON.stringify({ games, used, positions: Object.fromEntries(stats) }));
console.log(`${games} games read, ${used} counted, ${stats.size} positions -> data/raw/stats.json`);
process.exit(0); // don't wait on an upstream pipe
