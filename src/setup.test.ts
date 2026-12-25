import { expect, test } from "vitest";
import { Chess } from "chess.js";

// Toolchain check: chess.js resolves and validates moves.
test("chess.js plays a gambit move order", () => {
  const game = new Chess();
  for (const san of ["e4", "c5", "d4", "cxd4", "c3"]) game.move(san);
  expect(game.fen()).toBe("rnbqkbnr/pp1ppppp/8/8/3pP3/2P5/PP3PPP/RNBQKBNR b KQkq - 0 3");
  expect(() => game.move("Ke3")).toThrow();
});
