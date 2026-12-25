import "cm-chessboard/assets/chessboard.css";
import "cm-chessboard/assets/extensions/markers/markers.css";
import "cm-chessboard/assets/extensions/promotion-dialog/promotion-dialog.css";
import "cm-chessboard/assets/extensions/arrows/arrows.css";
import "./style.css";
import piecesUrl from "cm-chessboard/assets/pieces/standard.svg?url";
import markersUrl from "cm-chessboard/assets/extensions/markers/markers.svg?url";
import arrowsUrl from "cm-chessboard/assets/extensions/arrows/arrows.svg?url";
import { Chessboard, FEN, INPUT_EVENT_TYPE, COLOR } from "cm-chessboard";
import { Markers, MARKER_TYPE } from "cm-chessboard/src/extensions/markers/Markers.js";
import { ARROW_TYPE } from "cm-chessboard/src/extensions/arrows/Arrows.js";
import { KnightArrows } from "./knight-arrows";
import { PromotionDialog, PROMOTION_DIALOG_RESULT_TYPE } from "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js";
import { Chess, type Square } from "chess.js";
import gambitList from "../data/gambit-list.json";
import summary from "../data/gambit-summary.json";
import traitsData from "../data/gambit-traits.json";
import { BUCKETS, bestGambits, fenKey, filterGambits, movesAt, nextRootMove, planMatches, positionStat, seenCount, type CastleFilter, type MaterialFilter, type Traits, type Bucket, type Gambit, type GambitMeta, type Notes, type Progress, type Summary } from "./tree";

// Each gambit JSON becomes its own chunk, fetched only when opened.
const loaders = import.meta.glob<Gambit>("../data/gambits/*.json", { import: "default" });
const noteLoaders = import.meta.glob<Notes>("../data/notes/*.json", { import: "default" });
const list = gambitList as GambitMeta[];
const traits = traitsData as Record<string, Traits>;
const MIN_N = 20; // below this a stat is shown dimmed (same as the pipeline's --min-n)
const BEST_MIN_N = 100; // root games needed in a bucket before a gambit is ranked
const LAST_MOVE = { class: "marker-last-move", slice: "markerSquare" };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
function h(tag: string, props: Record<string, any> = {}, ...kids: (Node | string)[]) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
const pct = (x: number) => `${Math.round(x * 100)}%`;

let gambit: Gambit | null = null;
let notes: Notes = {};
const PROGRESS_KEY = "gambits-master:progress";
let progress: Progress = (() => {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "{}"); } catch { return {}; }
})();
let sans: string[] = [];
let ply = 0;
let chess = new Chess();

const board = new Chessboard($("board"), {
  position: FEN.start,
  style: { cssClass: "green", pieces: { file: piecesUrl } },
  extensions: [{ class: Markers, props: { sprite: markersUrl, autoMarkers: MARKER_TYPE.frame } }, { class: KnightArrows, props: { sprite: arrowsUrl } }, { class: PromotionDialog }],
});

function play(san: string) {
  sans = [...sans.slice(0, ply), san]; // a new move after jumping back drops the old continuation
  ply = sans.length;
}

function goTo(p: number) {
  ply = Math.max(0, Math.min(p, sans.length));
  render();
}

board.enableMoveInput((event: any) => {
  switch (event.type) {
    case INPUT_EVENT_TYPE.moveInputStarted: {
      const moves = chess.moves({ square: event.squareFrom as Square, verbose: true });
      board.addLegalMovesMarkers(moves);
      return moves.length > 0;
    }
    case INPUT_EVENT_TYPE.validateMoveInput: {
      board.removeLegalMovesMarkers();
      const moves = chess.moves({ square: event.squareFrom as Square, verbose: true }).filter((m) => m.to === event.squareTo);
      if (!moves.length) return false;
      if (moves[0].promotion) {
        board.showPromotionDialog(event.squareTo, chess.turn() === "w" ? COLOR.white : COLOR.black, (r: any) => {
          const m = r.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected && moves.find((x) => x.promotion === r.piece.charAt(1));
          if (m) play(m.san);
          render();
        });
      } else play(moves[0].san);
      return true;
    }
    case INPUT_EVENT_TYPE.moveInputCanceled:
      board.removeLegalMovesMarkers();
      break;
    case INPUT_EVENT_TYPE.moveInputFinished:
      if (!board.isPromotionDialogShown()) render();
      break;
  }
});

function render() {
  chess = new Chess();
  for (const san of sans.slice(0, ply)) chess.move(san);
  board.setPosition(chess.fen(), true);
  board.removeMarkers(LAST_MOVE);
  const last = chess.history({ verbose: true }).at(-1);
  if (last) [last.from, last.to].forEach((sq) => board.addMarker(LAST_MOVE, sq));
  const note = notes[fenKey(chess.fen())];
  board.removeArrows();
  for (const a of note?.arrows ?? []) board.addArrow(ARROW_TYPE.default, a.slice(0, 2), a.slice(2));
  $("notes").replaceChildren(h("p", note ? {} : { className: "muted" }, note?.text ?? coachFallback()));
  recordSeen();
  renderTree();
  renderHistory();
}

function coachFallback() {
  if (!gambit) return "Pick a gambit from the gambit list to start.";
  if (!(fenKey(chess.fen()) in gambit.positions)) return "This position is out of book. Use ◀ to go back to the gambit tree.";
  return "No note for this position yet. The table shows what players chose here.";
}

/** Bar beside the board: the gambit side's score (win + half draw) from games through this position. */
function renderWinBar(rows: ReturnType<typeof movesAt>) {
  const bar = $("winbar");
  const s = rows && positionStat(rows);
  const black = gambit?.side === "black";
  bar.classList.toggle("black", black);
  bar.classList.toggle("empty", !s?.n);
  const score = s?.n ? s.w + s.d / 2 : 0.5;
  (bar.querySelector(".fill") as HTMLElement).style.height = pct(score);
  bar.querySelector(".label")!.textContent = s?.n ? pct(score) : "";
  bar.title = s?.n ? `${gambit!.side === "white" ? "White" : "Black"} scores ${pct(score)} from ${s.n} games here (not an engine)` : "No game data here";
}

let side: "" | "white" | "black" = "";
const TOP_ROWS = 8; // book moves shown before "Show all"
let showAll = false;

function recordSeen() {
  const k = fenKey(chess.fen());
  if (!gambit || !(k in gambit.positions)) return;
  const seen = (progress[gambit.id] ??= []);
  if (seen.includes(k)) return;
  seen.push(k);
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* storage full or blocked: progress is a nice-to-have */ }
  renderPicker();
}

function renderTree() {
  const out = $("tree");
  out.replaceChildren();
  if (!gambit) return renderWinBar(null), out.append(h("p", { className: "hint" }, "Pick a gambit to start."));
  const bucket = ($("bucket") as HTMLSelectElement).value as Bucket | "";
  const next = nextRootMove(sans.slice(0, ply), gambit.root);
  const rows = movesAt(gambit, chess.fen(), bucket || null);
  renderWinBar(rows);
  if (next) return out.append(h("p", { className: "hint" }, "Gambit line continues: ", h("button", { className: "san", onclick: () => (play(next), render()) }, next)));
  out.append(h("p", { className: "hint" }, `Seen ${seenCount(progress, gambit)} of ${Object.keys(gambit.positions).length} book positions`));
  if (!rows) return out.append(h("p", { className: "oob" }, "Out of book"));
  if (!rows.length) return out.append(h("p", { className: "hint" }, "No games in this rating range."));
  const side = gambit.side === "white" ? "White" : "Black";
  out.append(
    h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, "Move"), h("th", {}, "Games"), h("th", {}, `${side} wins`))),
      h("tbody", {}, ...rows.slice(0, showAll ? rows.length : TOP_ROWS).map((r) =>
        h("tr", { className: r.n < MIN_N ? "few" : "", title: `${r.n} games · W ${pct(r.w)} D ${pct(r.d)} L ${pct(r.l)} (${side}'s view)` },
          h("td", {}, h("button", { className: "san", onclick: () => (play(r.san), render()) }, r.san)),
          h("td", {}, `${pct(r.share)} (${r.n})`),
          h("td", {}, h("span", { className: "bar", style: `--w:${pct(r.w)};--d:${pct(r.d)}` }), pct(r.w)),
        ))),
    ),
  );
  if (rows.length > TOP_ROWS) out.append(h("button", { className: "more", onclick: () => ((showAll = !showAll), renderTree()) },
    showAll ? "Show fewer" : `Show all ${rows.length} moves`));
}

function renderHistory() {
  const out = $("history");
  out.replaceChildren();
  sans.forEach((san, i) => {
    if (i % 2 === 0) out.append(h("span", { className: "num" }, `${i / 2 + 1}.`));
    out.append(h("button", { className: `san${i + 1 === ply ? " current" : ""}${i >= ply ? " future" : ""}`, onclick: () => goTo(i + 1) }, san));
  });
  if (sans.length % 2) out.append(h("span"));
}

function renderPicker() {
  const castle = ($("castle") as HTMLSelectElement).value as CastleFilter, material = ($("material") as HTMLSelectElement).value as MaterialFilter;
  const shown = filterGambits(list, ($("search") as HTMLInputElement).value, ($("family") as HTMLSelectElement).value, side)
    .filter((g) => planMatches(traits[g.id], castle, material));
  if (!shown.length) return $("picker").replaceChildren(h("li", { className: "empty" }, "No gambits found."));
  $("picker").replaceChildren(...shown.map((g) => {
    const seen = progress[g.id]?.length;
    const t = traits[g.id];
    const given = !t ? "" : t.sacrifice >= 3 ? `down ${t.sacrifice} pawns' worth (a piece or more)` : t.sacrifice === 2 ? "down 2 pawns' worth" : t.sacrifice ? "down 1 pawn" : "material back";
    const title = t ? `First 10 moves after the gambit: castles kingside in ${pct(t.castleShort)} of games, queenside in ${pct(t.castleLong)}; main line: ${given}` : "";
    return h("li", {}, h("button", { className: g.id === gambit?.id ? "current" : "", title, onclick: () => openGambit(g), "aria-current": g.id === gambit?.id ? "true" : "false" },
      g.name, h("small", {}, ` ${g.eco} · ${g.side}`),
      ...(seen ? [h("span", { className: "seen", title: `You have seen ${seen} positions of this gambit` }, `seen ${seen}`)] : [])));
  }));
}

function renderBest() {
  const bucket = ($("bucket") as HTMLSelectElement).value as Bucket | "";
  const top = bestGambits(list, summary as Summary, bucket || null, BEST_MIN_N).slice(0, 10);
  $("best").replaceChildren(...top.map((g) =>
    h("li", {}, h("button", { onclick: () => openGambit(g), title: `${g.n} games · W ${pct(g.w)} D ${pct(g.d)} L ${pct(g.l)}` },
      h("span", { className: "score" }, pct(g.score)), h("span", {}, g.name, h("small", {}, ` ${g.side}`))))));
}

async function openGambit(meta: GambitMeta) {
  const load = loaders[`../data/gambits/${meta.id}.json`];
  if (!load) return alert(`No data for ${meta.name}`);
  [gambit, notes] = await Promise.all([load(), noteLoaders[`../data/notes/${meta.id}.json`]?.() ?? {}]);
  sans = [...gambit.root];
  ply = sans.length;
  board.setOrientation(gambit.side === "white" ? COLOR.white : COLOR.black);
  $("title").textContent = `${gambit.name} (${gambit.eco})`;
  render(); // records the root as seen first, so the picker shows the seen count
  renderPicker();
  // Phones stack the list under the board: jump back up to the board after picking.
  if (matchMedia("(max-width: 760px)").matches) scrollTo({ top: 0, behavior: "smooth" });
}

$<HTMLSelectElement>("bucket").append(h("option", { value: "" }, "All ratings"), ...BUCKETS.map((b) => h("option", { value: b }, b)));
$<HTMLSelectElement>("family").append(h("option", { value: "" }, "All families"), ...[...new Set(list.map((g) => g.family))].sort().map((f) => h("option", { value: f }, f)));
$("bucket").onchange = () => (renderTree(), renderBest());
$("family").onchange = $("castle").onchange = $("material").onchange = $("search").oninput = renderPicker;
$("back").onclick = () => goTo(ply - 1);
$("forward").onclick = () => goTo(ply + 1);
$("first").onclick = () => goTo(0);
$("last").onclick = () => goTo(sans.length);
$("flip").onclick = () => board.setOrientation(board.getOrientation() === COLOR.white ? COLOR.black : COLOR.white);
for (const b of document.querySelectorAll<HTMLButtonElement>(".seg button")) b.onclick = () => {
  side = b.dataset.side as typeof side;
  for (const x of document.querySelectorAll(".seg button")) x.setAttribute("aria-pressed", String(x === b));
  renderPicker();
};
document.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === "ArrowLeft") goTo(ply - 1);
  if (e.key === "ArrowRight") goTo(ply + 1);
});
renderPicker();
renderBest();
render();

// Offline: sw.js is generated by scripts/build-sw.js after `vite build`, so it only exists in production builds.
if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
