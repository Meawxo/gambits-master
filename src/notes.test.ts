import { expect, test } from "vitest";
import { Chess } from "chess.js";
import { fenKey, type Notes } from "./tree";
import list from "../data/gambit-list.json";

const files = import.meta.glob<Notes>("../data/notes/*.json", { eager: true, import: "default" });

const SAN = /^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)[+#]?$/;

/** Move sequences written in note text ("5...d5! 6.Bxd5 Nf6") as [ply before the first move, SANs]. */
export function textLines(text: string): [number, string[]][] {
  const out: [number, string[]][] = [];
  let cur: string[] | null = null;
  let pending: number | null = null; // ply from a bare "4." waiting for its move
  for (const raw of text.split(/\s+/)) {
    const tok = raw.replace(/^[("]+/, "").replace(/[),;:"]+$/, "").replace(/(?<!^\d+)\.$/, "").replace(/[!?]+$/, "");
    const num = tok.match(/^(\d+)\.(\.\.)?(.*)$/);
    if (num) {
      const ply = (+num[1] - 1) * 2 + (num[2] ? 1 : 0);
      const san = num[3].replace(/[!?]+$/, "");
      if (!san) { pending = ply; continue; }
      if (!SAN.test(san)) { cur = null; continue; }
      if (cur && out.at(-1)![0] + cur.length === ply) cur.push(san); // "6.Bxd5" continuing the sequence
      else out.push([ply, (cur = [san])]);
    } else if (pending !== null && SAN.test(tok)) {
      out.push([pending, (cur = [tok])]);
    } else if (cur && SAN.test(tok)) cur.push(tok);
    else cur = null;
    if (!num) pending = null;
  }
  return out;
}

/** Replays each text sequence from the latest position known at its ply (the note's line, then earlier sequences). */
function checkText(line: string[], text: string): string[] {
  const errors: string[] = [];
  const known = new Map<number, string>();
  const c = new Chess();
  known.set(0, c.fen());
  line.forEach((s, i) => (c.move(s), known.set(i + 1, c.fen())));
  for (const [ply, sans] of textLines(text)) {
    const fen = known.get(ply);
    if (!fen) { errors.push(`no position for ply ${ply}: ${sans.join(" ")}`); continue; }
    const g = new Chess(fen);
    for (const [i, s] of sans.entries()) {
      let m;
      try { m = g.move(s); } catch { errors.push(`illegal ${s} in ${sans.join(" ")}`); break; }
      if (m.san !== s) { errors.push(`${s} should be written ${m.san}`); break; }
      known.set(ply + i + 1, g.fen());
    }
  }
  return errors;
}

test("textLines reads move numbers, continuations and annotations", () => {
  expect(textLines("After 3...dxc3 4.Bc4 cxb2 5.Bxb2 it is. Best is 3...d5!, or 4. Nf3 here. Then 4.Bc4.")).toEqual([
    [5, ["dxc3", "Bc4", "cxb2", "Bxb2"]], [5, ["d5"]], [6, ["Nf3"]], [6, ["Bc4"]],
  ]);
});

// Hand-written notes: each key must be the FEN its `line` reaches, so a mistyped FEN can't slip in,
// and every move sequence in the text must be legal with checks and mates marked correctly.
test("notes: keys match their lines, text moves are legal, arrows are square pairs, ids exist", () => {
  const ids = new Set(list.map((g) => g.id));
  expect(Object.keys(files).length).toBeGreaterThan(0);
  const errors: string[] = [];
  for (const [path, notes] of Object.entries(files)) {
    expect(ids.has(path.match(/([^/]+)\.json$/)![1]), path).toBe(true);
    for (const [key, note] of Object.entries(notes)) {
      const chess = new Chess();
      for (const san of note.line.split(" ")) chess.move(san);
      expect(fenKey(chess.fen()), `${path}: ${note.line}`).toBe(key);
      expect(note.text.length).toBeGreaterThan(0);
      for (const a of note.arrows ?? []) expect(a).toMatch(/^[a-h][1-8][a-h][1-8]$/);
      errors.push(...checkText(note.line.split(" "), note.text).map((e) => `${path} [${note.line}]: ${e}`));
    }
  }
  expect(errors).toEqual([]);
});
