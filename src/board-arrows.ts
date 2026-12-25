// Arrows in a chess-site style: thick, semi-transparent orange shaft with a wide head, drawn from square centres.
// Replaces cm-chessboard's straight sprite arrows; knight moves get an L-shaped arrow (long leg first).
import { Arrows } from "cm-chessboard/src/extensions/arrows/Arrows.js";
import { Svg } from "cm-chessboard/src/lib/Svg.js";
import { knightElbow } from "./tree";

// Sizes as fractions of a square.
const SHAFT = 0.2, HEAD_LEN = 0.45, HEAD_HALF = 0.28, START_GAP = 0.25;

export class BoardArrows extends Arrows {
  drawArrow(arrow: { from: string; to: string }) {
    const view = this.chessboard.view;
    const sq = Math.min(view.squareWidth, view.squareHeight);
    const center = (s: string) => {
      const p = view.squareToPoint(s);
      return { x: p.x + view.squareWidth / 2, y: p.y + view.squareHeight / 2 };
    };
    const elbow = knightElbow(arrow.from, arrow.to);
    const pts = [center(arrow.from), ...(elbow ? [center(elbow)] : []), center(arrow.to)];
    const unit = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
    };
    const d0 = unit(pts[0], pts[1]);
    pts[0] = { x: pts[0].x + d0.x * START_GAP * sq, y: pts[0].y + d0.y * START_GAP * sq };
    const tip = pts[pts.length - 1];
    const d = unit(pts[pts.length - 2], tip);
    const base = { x: tip.x - d.x * HEAD_LEN * sq, y: tip.y - d.y * HEAD_LEN * sq };
    const n = { x: -d.y * HEAD_HALF * sq, y: d.x * HEAD_HALF * sq };

    // Opacity on the group, so shaft and head don't overlap into a darker patch.
    const g = Svg.addElement(this.arrowGroup, "g", { class: "board-arrow", "data-arrow": arrow.from + arrow.to });
    Svg.addElement(g, "polyline", {
      points: [...pts.slice(0, -1), base].map((p) => `${p.x},${p.y}`).join(" "),
      fill: "none", "stroke-width": SHAFT * sq, "stroke-linejoin": "miter", "stroke-linecap": "butt",
    });
    Svg.addElement(g, "polygon", { points: [tip, { x: base.x + n.x, y: base.y + n.y }, { x: base.x - n.x, y: base.y - n.y }].map((p) => `${p.x},${p.y}`).join(" ") });
  }
}
