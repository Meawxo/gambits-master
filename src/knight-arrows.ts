// cm-chessboard's Arrows draws straight lines; knight moves get an L-shaped arrow (long leg first) instead.
import { Arrows } from "cm-chessboard/src/extensions/arrows/Arrows.js";
import { Svg } from "cm-chessboard/src/lib/Svg.js";
import { knightElbow } from "./tree";

export class KnightArrows extends Arrows {
  drawArrow(arrow: { from: string; to: string; type: { class: string } }, index: number) {
    const elbow = knightElbow(arrow.from, arrow.to);
    if (!elbow) return super.drawArrow(arrow, index);
    const view = this.chessboard.view;
    const center = (sq: string) => {
      const p = view.squareToPoint(sq);
      return { x: p.x + view.squareWidth / 2, y: p.y + view.squareHeight / 2 };
    };
    const a = center(arrow.from), e = center(elbow), b = center(arrow.to);
    // Stop short of the target centre, like straight arrows, so the head doesn't cover the piece.
    const len = Math.hypot(b.x - e.x, b.y - e.y) || 1;
    const back = (Math.min(view.squareWidth, view.squareHeight) / 2) * this.props.offsetTo;
    const end = { x: b.x - ((b.x - e.x) / len) * back, y: b.y - ((b.y - e.y) / len) * back };

    const group = Svg.addElement(this.arrowGroup, "g", { class: "arrow knight " + arrow.type.class, "data-arrow": arrow.from + arrow.to });
    const id = `arrow-${this.instanceId}-${index}-${arrow.from}${arrow.to}`;
    const marker = Svg.addElement(Svg.addElement(group, "defs"), "marker", {
      id, markerWidth: this.props.headSize, markerHeight: this.props.headSize, refX: 20, refY: 20, viewBox: "0 0 40 40", orient: "auto", class: "arrow-head",
    });
    Svg.addElement(marker, "use", { href: `${this.chessboard.props.assetsCache ? "" : this.getSpriteUrl()}#${this.props.slice}` });
    const line = Svg.addElement(group, "polyline", {
      points: `${a.x},${a.y} ${e.x},${e.y} ${end.x},${end.y}`, class: "arrow-line", "marker-end": `url(#${id})`,
      "stroke-width": `${((view.scalingX + view.scalingY) / 2) * 8}px`,
    });
    line.style.fill = "none";
    line.style.strokeLinejoin = "round";
  }
}
