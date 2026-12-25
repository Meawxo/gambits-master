// Pure lookup/filter logic for the app (no DOM), so it can be tested.

// shortcut: duplicated from scripts/lib.js (plain JS, untyped); keep the two in sync if buckets change.
export const BUCKETS = ["<1000", "1000-1400", "1400-1800", "1800-2200", "2200+"] as const;
export type Bucket = (typeof BUCKETS)[number];

export type Stat = { n: number; w: number; d: number; l: number };
export type GambitMeta = { id: string; name: string; eco: string; family: string; side: "white" | "black"; root: string[] };
export type Gambit = GambitMeta & {
  games: number;
  positions: Record<string, { moves: Record<string, { byRating: Partial<Record<Bucket, Stat>> }> }>;
};
export type MoveRow = Stat & { san: string; share: number };

export const fenKey = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

/** Merge the chosen bucket (or all buckets when null) into one game-weighted stat. */
export function statFor(byRating: Partial<Record<Bucket, Stat>>, bucket: Bucket | null): Stat {
  const parts = (bucket ? [byRating[bucket]] : Object.values(byRating)).filter((s): s is Stat => !!s);
  const n = parts.reduce((t, s) => t + s.n, 0);
  const avg = (k: "w" | "d" | "l") => (n ? parts.reduce((t, s) => t + s[k] * s.n, 0) / n : 0);
  return { n, w: avg("w"), d: avg("d"), l: avg("l") };
}

/** Book moves at a FEN, most played first; null when the position is out of book. */
export function movesAt(g: Gambit, fen: string, bucket: Bucket | null): MoveRow[] | null {
  const pos = g.positions[fenKey(fen)];
  if (!pos) return null;
  const rows = Object.entries(pos.moves)
    .map(([san, m]) => ({ san, ...statFor(m.byRating, bucket), share: 0 }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
  const total = rows.reduce((t, r) => t + r.n, 0);
  for (const r of rows) r.share = r.n / total;
  return rows;
}

/** All games through a position (its book moves combined), from the gambit side's view. */
export function positionStat(rows: MoveRow[]): Stat {
  const n = rows.reduce((t, r) => t + r.n, 0);
  const avg = (k: "w" | "d" | "l") => (n ? rows.reduce((t, r) => t + r[k] * r.n, 0) / n : 0);
  return { n, w: avg("w"), d: avg("d"), l: avg("l") };
}

/** Next gambit move while the played line is still a prefix of the root, else null. */
export function nextRootMove(played: string[], root: string[]): string | null {
  if (played.length >= root.length) return null;
  return played.every((san, i) => san === root[i]) ? root[played.length] : null;
}

/** Filter by name search, opening family and side ("" = any). */
export function filterGambits<T extends GambitMeta>(list: T[], query: string, family: string, side: "" | "white" | "black" = ""): T[] {
  const q = query.trim().toLowerCase();
  return list.filter((g) => (!family || g.family === family) && (!side || g.side === side) && (!q || g.name.toLowerCase().includes(q)));
}

export type Summary = Record<string, Partial<Record<Bucket, Stat>>>;
export type Ranked = GambitMeta & Stat & { score: number };

/** Gambits ranked by the gambit side's score (win + half a draw) in a bucket; skips thin samples. */
export function bestGambits(list: GambitMeta[], summary: Summary, bucket: Bucket | null, minN: number): Ranked[] {
  return list
    .map((g) => {
      const s = statFor(summary[g.id] ?? {}, bucket);
      return { ...g, ...s, score: s.w + s.d / 2 };
    })
    .filter((r) => r.n >= minN)
    .sort((a, b) => b.score - a.score);
}

/** Hand-written note at a position (data/notes/<id>.json, keyed by fenKey). Arrows are "e2e4" squares. */
export type Note = { line: string; text: string; arrows?: string[] };
export type Notes = Record<string, Note>;

/** Progress: gambit id -> fenKeys the user has visited. */
export type Progress = Record<string, string[]>;

/** Book positions of a gambit the user has visited. */
export const seenCount = (p: Progress, g: Gambit) => (p[g.id] ?? []).filter((k) => k in g.positions).length;

/** Elbow square for an L-shaped knight arrow (long leg first), or null when from→to isn't a knight jump. */
export function knightElbow(from: string, to: string): string | null {
  const df = to.charCodeAt(0) - from.charCodeAt(0), dr = +to[1] - +from[1];
  const a = Math.abs(df), b = Math.abs(dr);
  if (!((a === 1 && b === 2) || (a === 2 && b === 1))) return null;
  return b === 2 ? from[0] + to[1] : to[0] + from[1];
}

/** Plan traits per gambit, from data/gambit-traits.json (written by scripts/summarize.js). */
export type Traits = { castleShort: number; castleLong: number; sacrifice: number };
export type CastleFilter = "" | "short" | "long";
export type MaterialFilter = "" | "0" | "1" | "2" | "3";
// Share of games where the gambit side castles that way within the tree. Long castling is rare in gambits, hence the lower bar.
export const CASTLE_MIN = { short: 0.2, long: 0.05 };

export function planMatches(t: Traits | undefined, castle: CastleFilter, material: MaterialFilter): boolean {
  if (!castle && !material) return true;
  if (!t) return false;
  if (castle === "short" && t.castleShort < CASTLE_MIN.short) return false;
  if (castle === "long" && t.castleLong < CASTLE_MIN.long) return false;
  if (material === "3") return t.sacrifice >= 3;
  return !material || t.sacrifice === +material;
}
