// cm-chessboard ships no types; shortcut: typed as any, add real types if we start relying on more of its API.
declare module "cm-chessboard" {
  export const Chessboard: any;
  export const FEN: { start: string; empty: string };
  export const INPUT_EVENT_TYPE: Record<string, string>;
  export const COLOR: { white: "w"; black: "b" };
}
declare module "cm-chessboard/src/extensions/markers/Markers.js" {
  export const Markers: any;
  export const MARKER_TYPE: Record<string, { class: string; slice: string }>;
}
declare module "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js" {
  export const PromotionDialog: any;
  export const PROMOTION_DIALOG_RESULT_TYPE: Record<string, string>;
}
declare module "cm-chessboard/src/extensions/arrows/Arrows.js" {
  export const Arrows: any;
  export const ARROW_TYPE: Record<string, { class: string }>;
}
declare module "cm-chessboard/src/lib/Svg.js" {
  export const Svg: { addElement(parent: Element, name: string, attrs?: Record<string, string | number>): SVGElement };
}
