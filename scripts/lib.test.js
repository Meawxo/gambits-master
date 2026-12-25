import { expect, test } from "vitest";
import { Chess } from "chess.js";
import { bucket, buildTree, countGame, family, fenKey, gambitTraits, materialBalance, movetextToSans, pgnToSans, rootSummary } from "./lib.js";

test("fenKey drops move clocks", () => {
  expect(fenKey(new Chess().fen())).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -");
});

test("rating buckets", () => {
  expect([999, 1000, 1399, 1400, 1800, 2199, 2200].map(bucket)).toEqual([
    "<1000", "1000-1400", "1000-1400", "1400-1800", "1800-2200", "1800-2200", "2200+",
  ]);
});

test("movetext and pgn parsing", () => {
  const line = "1. e4 { [%clk 0:03:00] } 1... c5?! { [%eval 0.3] } 2. d4!! $1 cxd4 3. c3 1-0";
  expect(movetextToSans(line)).toEqual(["e4", "c5", "d4", "cxd4", "c3"]);
  expect(pgnToSans("1. e4 c5 2. d4 cxd4 3. c3")).toEqual(["e4", "c5", "d4", "cxd4", "c3"]);
  expect(family(["e4", "c5"])).toBe("Sicilian");
  expect(family(["d4", "e5"])).toBe("1.d4 other");
});

// Tiny fixture: four Smith-Morra games and one that never reaches the root.
const GAMES = [
  ["1. e4 c5 2. d4 cxd4 3. c3 dxc3 4. Nxc3 1-0", 900],
  ["1. e4 c5 2. d4 cxd4 3. c3 dxc3 4. Nxc3 0-1", 950],
  ["1. e4 c5 2. d4 cxd4 3. c3 dxc3 4. Nxc3 1/2-1/2", 1500],
  ["1. e4 c5 2. d4 cxd4 3. c3 Nf6 4. e5 1-0", 1500],
  ["1. e4 e5 2. Nf3 Nc6 1-0", 1500],
];
const smith = { id: "smith-morra", side: "white", root: ["e4", "c5", "d4", "cxd4", "c3"] };

function aggregate(minSeen) {
  const c = new Chess();
  smith.root.forEach((s) => c.move(s));
  const rootKey = fenKey(c.fen());
  const stats = new Map([[rootKey, {}]]);
  for (const [text, rating] of GAMES) {
    const result = text.split(" ").pop();
    countGame(stats, [smith.root], movetextToSans(text), rating, result, { depth: 4, minSeen });
  }
  return { stats, rootKey };
}

test("countGame counts root replies per bucket from White's view", () => {
  const { stats, rootKey } = aggregate(1);
  expect(stats.get(rootKey)).toEqual({
    dxc3: { "<1000": { n: 2, w: 1, d: 0 }, "1400-1800": { n: 1, w: 0, d: 1 } },
    Nf6: { "1400-1800": { n: 1, w: 1, d: 0 } },
  });
  expect(stats.size).toBe(5); // root, after dxc3, after Nxc3, after Nf6, after e5
});

test("countGame only tracks a position after minSeen games reach it", () => {
  const { stats } = aggregate(2);
  // after dxc3: tracked from game 2, so game 1's Nxc3 is missed; after Nxc3: games 2-3
  expect(stats.size).toBe(3);
});

test("buildTree keeps moves with n >= minN and flips results to the gambit side", () => {
  const { stats, rootKey } = aggregate(1);
  const tree = buildTree(smith, Object.fromEntries(stats), { depth: 4, minN: 2 });
  expect(tree.games).toBe(4);
  expect(Object.keys(tree.positions[rootKey].moves)).toEqual(["dxc3"]);
  expect(tree.positions[rootKey].moves.dxc3.byRating["<1000"]).toEqual({ n: 2, w: 0.5, d: 0, l: 0.5 });
  const black = buildTree({ ...smith, side: "black" }, Object.fromEntries(stats), { depth: 1, minN: 1 });
  expect(black.positions[rootKey].moves.Nf6.byRating["1400-1800"]).toEqual({ n: 1, w: 0, d: 0, l: 1 });
});

test("rootSummary merges root replies per bucket, weighted by games", () => {
  const tree = {
    root: ["e4", "e5", "f4"],
    positions: {
      "rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq -": {
        moves: {
          exf4: { byRating: { "<1000": { n: 30, w: 1, d: 0, l: 0 } } },
          d5: { byRating: { "<1000": { n: 10, w: 0, d: 0, l: 1 }, "2200+": { n: 5, w: 0.4, d: 0.2, l: 0.4 } } },
        },
      },
    },
  };
  expect(rootSummary(tree)).toEqual({ "<1000": { n: 40, w: 0.75, d: 0, l: 0.25 }, "2200+": { n: 5, w: 0.4, d: 0.2, l: 0.4 } });
});

// Tiny hand-made tree: SAN line -> { move: games } at the position that line reaches.
function fixtureTree(side, root, lines) {
  const positions = {};
  for (const [line, moves] of Object.entries(lines)) {
    const c = new Chess();
    for (const san of [...root, ...(line ? line.split(" ") : [])]) c.move(san);
    positions[fenKey(c.fen())] = { moves: Object.fromEntries(Object.entries(moves).map(([san, n]) => [san, { byRating: { "<1000": { n, w: 0.5, d: 0, l: 0.5 } } }])) };
  }
  return { side, root, positions };
}

test("materialBalance counts pawns from one side's view", () => {
  expect(materialBalance(new Chess().fen(), "w")).toBe(0);
  const c = new Chess();
  for (const san of ["e4", "d5", "exd5"]) c.move(san);
  expect(materialBalance(c.fen(), "w")).toBe(1);
  expect(materialBalance(c.fen(), "b")).toBe(-1);
});

test("gambitTraits: castling chance from move shares, sacrifice at the end of the main line", () => {
  const italian = fixtureTree("white", ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"], { "": { "O-O": 30, d3: 10 }, d3: { Nf6: 10 }, "d3 Nf6": { "O-O": 5, Nc3: 5 } });
  expect(gambitTraits(italian)).toMatchObject({ castleShort: 0.88, castleLong: 0, sacrifice: 0 }); // .75 + .25 * .5
  const morra = fixtureTree("white", ["e4", "c5", "d4", "cxd4", "c3"], { "": { dxc3: 10 }, dxc3: { Nxc3: 10 } });
  expect(gambitTraits(morra).sacrifice).toBe(1);
});
