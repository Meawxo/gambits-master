import { expect, test } from "vitest";
import { Chess } from "chess.js";
import { fenKey, type Notes } from "./tree";
import list from "../data/gambit-list.json";

const files = import.meta.glob<Notes>("../data/notes/*.json", { eager: true, import: "default" });

// Hand-written notes: each key must be the FEN its `line` reaches, so a mistyped FEN can't slip in.
test("notes: keys match their lines, arrows are square pairs, ids exist", () => {
  const ids = new Set(list.map((g) => g.id));
  expect(Object.keys(files).length).toBeGreaterThan(0);
  for (const [path, notes] of Object.entries(files)) {
    expect(ids.has(path.match(/([^/]+)\.json$/)![1]), path).toBe(true);
    for (const [key, note] of Object.entries(notes)) {
      const chess = new Chess();
      for (const san of note.line.split(" ")) chess.move(san);
      expect(fenKey(chess.fen()), `${path}: ${note.line}`).toBe(key);
      expect(note.text.length).toBeGreaterThan(0);
      for (const a of note.arrows ?? []) expect(a).toMatch(/^[a-h][1-8][a-h][1-8]$/);
    }
  }
});
