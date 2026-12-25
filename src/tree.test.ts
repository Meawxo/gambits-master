import { expect, test } from "vitest";
import { Chess } from "chess.js";
import { bestGambits, filterGambits, knightElbow, movesAt, planMatches, nextRootMove, positionStat, seenCount, statFor, type Gambit } from "./tree";
import smithMorra from "../data/gambits/smith-morra.json";

const meta = { eco: "X", side: "white" as const, root: [] };
const g: Gambit = {
  ...meta, id: "t", name: "Test", family: "F", games: 0,
  positions: {
    "8/8/8/8/8/8/8/K6k w - -": {
      moves: {
        Kb1: { byRating: { "<1000": { n: 30, w: 1, d: 0, l: 0 }, "2200+": { n: 10, w: 0, d: 0, l: 1 } } },
        Ka2: { byRating: { "2200+": { n: 60, w: 0.5, d: 0.5, l: 0 } } },
      },
    },
  },
};

test("statFor merges buckets weighted by game count", () => {
  const s = statFor(g.positions["8/8/8/8/8/8/8/K6k w - -"].moves.Kb1.byRating, null);
  expect(s).toEqual({ n: 40, w: 0.75, d: 0, l: 0.25 });
});

test("movesAt sorts by games, computes share, drops empty buckets, ignores move counters", () => {
  const all = movesAt(g, "8/8/8/8/8/8/8/K6k w - - 5 40", null)!;
  expect(all.map((r) => [r.san, r.share])).toEqual([["Ka2", 0.6], ["Kb1", 0.4]]);
  expect(movesAt(g, "8/8/8/8/8/8/8/K6k w - - 0 1", "<1000")!.map((r) => r.san)).toEqual(["Kb1"]);
  expect(movesAt(g, "8/8/8/8/8/8/8/K6k b - - 0 1", null)).toBeNull();
});

test("real gambit data: chess.js FEN after the root is in book", () => {
  const chess = new Chess();
  for (const san of smithMorra.root) chess.move(san);
  expect(movesAt(smithMorra as Gambit, chess.fen(), null)![0].san).toBe("dxc3");
});

test("nextRootMove follows the root prefix only", () => {
  expect(nextRootMove([], ["e4", "e5", "f4"])).toBe("e4");
  expect(nextRootMove(["e4", "e5"], ["e4", "e5", "f4"])).toBe("f4");
  expect(nextRootMove(["d4"], ["e4", "e5", "f4"])).toBeNull();
  expect(nextRootMove(["e4", "e5", "f4"], ["e4", "e5", "f4"])).toBeNull();
});

test("filterGambits by name and family", () => {
  const list = [{ ...meta, id: "a", name: "King's Gambit", family: "1.e4 e5" }, { ...meta, id: "b", name: "Benko Gambit", family: "1.d4 other" }];
  expect(filterGambits(list, " king", "").map((x) => x.id)).toEqual(["a"]);
  expect(filterGambits(list, "", "1.d4 other").map((x) => x.id)).toEqual(["b"]);
  expect(filterGambits(list, "gambit", "").length).toBe(2);
  const sided = [{ ...list[0], side: "white" as const }, { ...list[1], side: "black" as const }];
  expect(filterGambits(sided, "", "", "black").map((x) => x.id)).toEqual(["b"]);
  expect(filterGambits(sided, "", "", "").length).toBe(2);
});

test("bestGambits ranks by score in the bucket and drops thin samples", () => {
  const list = [{ ...meta, id: "a", name: "A", family: "F" }, { ...meta, id: "b", name: "B", family: "F" }, { ...meta, id: "c", name: "C", family: "F" }];
  const summary = {
    a: { "<1000": { n: 100, w: 0.5, d: 0.2, l: 0.3 } },
    b: { "<1000": { n: 100, w: 0.55, d: 0, l: 0.45 }, "2200+": { n: 500, w: 0.1, d: 0, l: 0.9 } },
    c: { "<1000": { n: 5, w: 1, d: 0, l: 0 } },
  };
  expect(bestGambits(list, summary, "<1000", 50).map((r) => [r.id, r.score])).toEqual([["a", 0.6], ["b", 0.55]]);
  expect(bestGambits(list, summary, null, 50).map((r) => r.id)).toEqual(["a", "b"]);
});

test("seenCount counts only visited book positions", () => {
  const k = "8/8/8/8/8/8/8/K6k w - -";
  expect(seenCount({ t: [k, "not/in/book w - -"] }, g)).toBe(1);
  expect(seenCount({}, g)).toBe(0);
});

test("positionStat combines move rows weighted by games", () => {
  const rows = [
    { san: "a", n: 30, w: 1, d: 0, l: 0, share: 0.75 },
    { san: "b", n: 10, w: 0, d: 1, l: 0, share: 0.25 },
  ];
  expect(positionStat(rows)).toEqual({ n: 40, w: 0.75, d: 0.25, l: 0 });
  expect(positionStat([])).toEqual({ n: 0, w: 0, d: 0, l: 0 });
});

test("knightElbow bends knight arrows along the long leg first", () => {
  expect(knightElbow("g1", "f3")).toBe("g3"); // two up, then one left
  expect(knightElbow("b8", "d7")).toBe("d8"); // two right, then one down
  expect(knightElbow("e5", "f7")).toBe("e7");
  expect(knightElbow("e2", "e4")).toBeNull();
  expect(knightElbow("c1", "g5")).toBeNull();
});

test("planMatches filters by castling chance and material given", () => {
  const morra = { castleShort: 0.43, castleLong: 0, sacrifice: 1 };
  const ryder = { castleShort: 0, castleLong: 0.2, sacrifice: 1 };
  const muzio = { castleShort: 0.1, castleLong: 0, sacrifice: 3 };
  expect(planMatches(morra, "short", "")).toBe(true);
  expect(planMatches(morra, "long", "")).toBe(false);
  expect(planMatches(ryder, "long", "1")).toBe(true);
  expect(planMatches(muzio, "", "3")).toBe(true);
  expect(planMatches({ ...muzio, sacrifice: 4 }, "", "3")).toBe(true); // "piece or more"
  expect(planMatches(morra, "", "2")).toBe(false);
  expect(planMatches(undefined, "", "")).toBe(true);
  expect(planMatches(undefined, "long", "")).toBe(false);
});
