// Pure helpers shared by the pipeline scripts. Tested in lib.test.js.
import { Chess } from "chess.js";

export const DEPTH = 10; // plies recorded after a gambit root

export const BUCKETS = ["<1000", "1000-1400", "1400-1800", "1800-2200", "2200+"];

/** FEN key: placement, side, castling, en passant (drops the move clocks). */
export const fenKey = (fen) => fen.split(" ").slice(0, 4).join(" ");

export function bucket(rating) {
  if (rating < 1000) return BUCKETS[0];
  if (rating < 1400) return BUCKETS[1];
  if (rating < 1800) return BUCKETS[2];
  if (rating < 2200) return BUCKETS[3];
  return BUCKETS[4];
}

/** "1. e4 c5 2. d4" -> ["e4", "c5", "d4"] */
export const pgnToSans = (pgn) => pgn.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t));

/** Movetext from a Lichess dump -> SAN list (drops comments, move numbers, NAGs, result). */
export const movetextToSans = (text) =>
  text
    .replace(/\{[^}]*\}/g, " ")
    .split(/\s+/)
    .filter((t) => t && !/^(\d+\.+|\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(t))
    .map((t) => t.replace(/[?!]+$/, ""));

/** Rough family for the app's filter, from the first moves. */
export function family(sans) {
  const [a, b] = sans;
  if (a === "e4" && b === "e5") return "1.e4 e5";
  if (a === "e4" && b === "c5") return "Sicilian";
  if (a === "e4") return "1.e4 other";
  if (a === "d4" && b === "d5") return "1.d4 d5";
  if (a === "d4") return "1.d4 other";
  return "Flank";
}

/** Parses lichess chess-openings TSV text into rows. */
export const parseTsv = (text) =>
  text
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [eco, name, pgn] = line.split("\t");
      return { eco, name, pgn };
    });

/**
 * Counts one game into `stats` (fenKey -> san -> bucket -> {n, w, d}, w/d from White's view).
 * A game is recorded only after it reaches a root (matched by move order), for `depth` plies.
 * shortcut: a position becomes tracked only after `minSeen` games reach it, so the first few
 * games into each node are not counted; fine for millions of games, keeps memory bounded.
 */
export function countGame(stats, roots, sans, rating, result, { depth, minSeen }) {
  // Match roots on SANs first so only matching games pay for a chess.js replay.
  const hits = roots.filter((r) => r.length <= sans.length && r.every((s, i) => s === sans[i]));
  if (!hits.length) return;
  const from = Math.min(...hits.map((r) => r.length));
  const until = Math.min(sans.length, Math.max(...hits.map((r) => r.length + depth)));
  const chess = new Chess();
  for (let ply = 0; ply < until; ply++) {
    let move = null;
    if (ply >= from) {
      const node = stats.get(fenKey(chess.fen()));
      if (!node) return; // not tracked yet
      move = node[sans[ply]] ??= {};
      const c = (move[bucket(rating)] ??= { n: 0, w: 0, d: 0 });
      c.n++;
      if (result === "1-0") c.w++;
      else if (result === "1/2-1/2") c.d++;
    }
    try {
      chess.move(sans[ply]);
    } catch {
      return; // bad SAN in the dump
    }
    if (move) {
      const child = fenKey(chess.fen());
      if (!stats.has(child) && total(move) >= minSeen) stats.set(child, {});
    }
  }
}

const total = (byBucket) => Object.values(byBucket).reduce((s, c) => s + c.n, 0);

/**
 * Builds the app JSON for one gambit from aggregated stats: walks from the root for `depth`
 * plies, keeping moves played in at least `minN` games. w/d/l are from the gambit side's view.
 */
export function buildTree(gambit, stats, { depth, minN }) {
  const chess = new Chess();
  for (const san of gambit.root) chess.move(san);
  const positions = {};
  let frontier = [chess.fen()];
  for (let d = 0; d < depth && frontier.length; d++) {
    const next = [];
    for (const fen of frontier) {
      const key = fenKey(fen);
      if (positions[key]) continue;
      const moves = {};
      positions[key] = { moves };
      for (const [san, byBucket] of Object.entries(stats[key] ?? {})) {
        if (total(byBucket) < minN) continue;
        const byRating = {};
        for (const [b, c] of Object.entries(byBucket)) {
          const black = c.n - c.w - c.d;
          const win = gambit.side === "white" ? c.w : black;
          const loss = gambit.side === "white" ? black : c.w;
          byRating[b] = { n: c.n, w: round(win / c.n), d: round(c.d / c.n), l: round(loss / c.n) };
        }
        moves[san] = { byRating };
        const child = new Chess(fen);
        child.move(san);
        next.push(child.fen());
      }
    }
    frontier = next;
  }
  const rootKey = fenKey(chess.fen());
  const games = Object.values(stats[rootKey] ?? {}).reduce((s, m) => s + total(m), 0);
  return { ...gambit, games, positions };
}

const round = (x) => Math.round(x * 100) / 100;

/** Gambit side's results at the root position, per rating bucket (all replies merged). */
export function rootSummary(tree) {
  const chess = new Chess();
  for (const san of tree.root) chess.move(san);
  const sums = {};
  for (const { byRating } of Object.values(tree.positions[fenKey(chess.fen())]?.moves ?? {})) {
    for (const [b, s] of Object.entries(byRating)) {
      const t = (sums[b] ??= { n: 0, w: 0, d: 0, l: 0 });
      t.n += s.n;
      for (const k of ["w", "d", "l"]) t[k] += s[k] * s.n;
    }
  }
  const out = {};
  for (const b of BUCKETS) {
    const t = sums[b];
    if (t) out[b] = { n: t.n, w: round(t.w / t.n), d: round(t.d / t.n), l: round(t.l / t.n) };
  }
  return out;
}
