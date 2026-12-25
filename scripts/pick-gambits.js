// Resolves the curated gambit picks against the lichess chess-openings list and writes
// data/gambit-list.json. Fails if any name + move order isn't in the list (CLAUDE.md rule).
import { readFileSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";
import { family, parseTsv, pgnToSans } from "./lib.js";

// [id, exact Lichess name, exact Lichess pgn]. First 25: README list. Rest: fill-ins.
const PICKS = [
  ["kings-gambit", "King's Gambit", "1. e4 e5 2. f4"],
  ["evans-gambit", "Italian Game: Evans Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4"],
  ["danish-gambit", "Danish Gambit", "1. e4 e5 2. d4 exd4 3. c3"],
  ["smith-morra", "Sicilian Defense: Smith-Morra Gambit", "1. e4 c5 2. d4 cxd4 3. c3"],
  ["scotch-gambit", "Scotch Game: Scotch Gambit", "1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4"],
  ["goring-gambit", "Scotch Game: Göring Gambit", "1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. c3"],
  ["queens-gambit", "Queen's Gambit", "1. d4 d5 2. c4"],
  ["blackmar-diemer", "Blackmar-Diemer Gambit", "1. d4 d5 2. e4"],
  ["vienna-gambit", "Vienna Game: Vienna Gambit", "1. e4 e5 2. Nc3 Nf6 3. f4"],
  ["halloween-gambit", "Four Knights Game: Halloween Gambit", "1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. Nxe5"],
  ["sicilian-wing-gambit", "Sicilian Defense: Wing Gambit", "1. e4 c5 2. b4"],
  ["halasz-gambit", "Sicilian Defense: Halasz Gambit", "1. e4 c5 2. d4 cxd4 3. f4"],
  ["morphy-gambit", "Sicilian Defense: Morphy Gambit", "1. e4 c5 2. d4 cxd4 3. Nf3"],
  ["froms-gambit", "Bird Opening: From's Gambit", "1. f4 e5"],
  ["englund-gambit", "Englund Gambit", "1. d4 e5"],
  ["albin-countergambit", "Queen's Gambit Declined: Albin Countergambit", "1. d4 d5 2. c4 e5"],
  ["budapest-gambit", "Indian Defense: Budapest Gambit", "1. d4 Nf6 2. c4 e5"],
  ["benko-gambit", "Benko Gambit", "1. d4 Nf6 2. c4 c5 3. d5 b5"],
  ["stafford-gambit", "Petrov's Defense: Stafford Gambit", "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6"],
  ["latvian-gambit", "Latvian Gambit", "1. e4 e5 2. Nf3 f5"],
  ["elephant-gambit", "Elephant Gambit", "1. e4 e5 2. Nf3 d5"],
  ["schliemann", "Ruy Lopez: Schliemann Defense", "1. e4 e5 2. Nf3 Nc6 3. Bb5 f5"],
  ["icelandic-palme", "Scandinavian Defense: Icelandic-Palme Gambit", "1. e4 d5 2. exd5 Nf6 3. c4 e6"],
  ["rousseau-gambit", "Italian Game: Rousseau Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 f5"],
  // README "Marshall (Sicilian)": Lichess only lists it as the Marshall Counterattack.
  ["sicilian-marshall", "Sicilian Defense: Marshall Counterattack", "1. e4 c5 2. Nf3 e6 3. d4 d5"],
  ["falkbeer-countergambit", "King's Gambit Declined: Falkbeer Countergambit", "1. e4 e5 2. f4 d5"],
  ["jerome-gambit", "Italian Game: Jerome Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. Bxf7+"],
  ["kieseritzky-gambit", "King's Gambit Accepted: Kieseritzky Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5"],
  ["allgaier-gambit", "King's Gambit Accepted: Allgaier Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ng5"],
  ["urusov-gambit", "Bishop's Opening: Urusov Gambit", "1. e4 e5 2. Bc4 Nf6 3. d4 exd4 4. Nf3"],
  ["staunton-gambit", "Dutch Defense: Staunton Gambit", "1. d4 f5 2. e4"],
  ["tennison-gambit", "Zukertort Opening: Tennison Gambit", "1. e4 d5 2. Nf3"],
  ["slav-winawer-countergambit", "Slav Defense: Winawer Countergambit", "1. d4 d5 2. c4 c6 3. Nc3 e5"],
  ["cochrane-gambit", "Petrov's Defense: Cochrane Gambit", "1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nxf7"],
  ["ponziani-countergambit", "Ponziani Opening: Ponziani Countergambit", "1. e4 e5 2. Nf3 Nc6 3. c3 f5"],
  ["portuguese-gambit", "Scandinavian Defense: Portuguese Gambit", "1. e4 d5 2. exd5 Nf6 3. d4 Bg4"],
  ["diemer-duhm-gambit", "French Defense: Diemer-Duhm Gambit", "1. e4 e6 2. d4 d5 3. c4"],
  ["blumenfeld-countergambit", "Blumenfeld Countergambit", "1. d4 Nf6 2. c4 e6 3. Nf3 c5 4. d5 b5"],
  ["blackburne-kostic-gambit", "Italian Game: Blackburne-Kostić Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4"],
  ["irish-gambit", "Irish Gambit", "1. e4 e5 2. Nf3 Nc6 3. Nxe5"],
  ["lopez-countergambit", "Philidor Defense: Lopez Countergambit", "1. e4 e5 2. Nf3 d6 3. Bc4 f5"],
  ["grob-gambit", "Grob Opening: Grob Gambit", "1. g4 d5 2. Bg2"],
  ["lisitsyn-gambit", "Zukertort Opening: Lisitsyn Gambit", "1. Nf3 f5 2. e4"],
  ["belgrade-gambit", "Four Knights Game: Scotch Variation, Belgrade Gambit", "1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. d4 exd4 5. Nd5"],
  ["boden-kieseritzky-gambit", "Bishop's Opening: Boden-Kieseritzky Gambit", "1. e4 e5 2. Nf3 Nf6 3. Bc4 Nxe4 4. Nc3"],
  ["blackburne-kloosterboer-gambit", "Scandinavian Defense: Blackburne-Kloosterboer Gambit", "1. e4 d5 2. exd5 c6"],
  ["ulysses-gambit", "Caro-Kann Defense: Ulysses Gambit", "1. e4 c6 2. d4 d5 3. Nf3 dxe4 4. Ng5"],
  ["slav-geller-gambit", "Slav Defense: Geller Gambit", "1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. e4"],
  ["caro-kann-von-hennig-gambit", "Caro-Kann Defense: von Hennig Gambit", "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Bc4"],
  ["hamppe-muzio-gambit", "Vienna Game: Hamppe-Muzio Gambit", "1. e4 e5 2. Nc3 Nc6 3. f4 exf4 4. Nf3 g5 5. Bc4 g4 6. O-O"],
  // 51-75: branch off the trees above, so they get stats from the same dump pass.
  ["bishops-gambit", "King's Gambit Accepted: Bishop's Gambit", "1. e4 e5 2. f4 exf4 3. Bc4"],
  ["kings-knights-gambit", "King's Gambit Accepted: King's Knight's Gambit", "1. e4 e5 2. f4 exf4 3. Nf3"],
  ["wild-muzio-gambit", "King's Gambit Accepted: Muzio Gambit, Wild Muzio Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. O-O"],
  ["salvio-gambit", "King's Gambit Accepted: Salvio Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. Ne5"],
  ["lolli-gambit", "King's Gambit Accepted: Lolli Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. Bxf7+"],
  ["mason-keres-gambit", "King's Gambit Accepted: Mason-Keres Gambit", "1. e4 e5 2. f4 exf4 3. Nc3"],
  ["rosentreter-gambit", "King's Gambit Accepted: Rosentreter Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. d4"],
  ["hanstein-gambit", "King's Gambit Accepted: Hanstein Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 Bg7 5. O-O"],
  ["ghulam-kassim-gambit", "King's Gambit Accepted: Ghulam-Kassim Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. d4"],
  ["quaade-gambit", "King's Gambit Accepted: Quaade Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Nc3"],
  ["kga-mcdonnell-gambit", "King's Gambit Accepted: McDonnell Gambit", "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. Nc3"],
  ["semi-slav-marshall-gambit", "Semi-Slav Defense: Marshall Gambit", "1. d4 d5 2. c4 e6 3. Nc3 c6 4. e4"],
  ["slav-diemer-gambit", "Slav Defense: Diemer Gambit", "1. d4 d5 2. c4 c6 3. e4"],
  ["schara-gambit", "Tarrasch Defense: Schara Gambit", "1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 cxd4"],
  ["hartlaub-charlick-gambit", "Englund Gambit: Hartlaub-Charlick Gambit", "1. d4 e5 2. dxe5 d6"],
  ["felbecker-gambit", "Englund Gambit: Felbecker Gambit", "1. d4 e5 2. dxe5 Nc6 3. Nf3 Bc5"],
  ["mosquito-gambit", "Englund Gambit: Mosquito Gambit", "1. d4 e5 2. dxe5 Qh4"],
  ["soller-gambit", "Englund Gambit: Soller Gambit", "1. d4 e5 2. dxe5 f6"],
  ["ryder-gambit", "Blackmar-Diemer Gambit Accepted: Ryder Gambit", "1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 exf3 5. Qxf3"],
  ["lemberger-countergambit", "Blackmar-Diemer Gambit: Lemberger Countergambit", "1. d4 d5 2. e4 dxe4 3. Nc3 e5"],
  ["von-popiel-gambit", "Blackmar-Diemer Gambit: von Popiel Gambit", "1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. Bg5"],
  ["paulsen-countergambit", "Elephant Gambit: Paulsen Countergambit", "1. e4 e5 2. Nf3 d5 3. exd5 e4"],
  ["maroczy-gambit", "Elephant Gambit: Maróczy Gambit", "1. e4 e5 2. Nf3 d5 3. exd5 Bd6"],
  ["bird-lasker-gambit", "Bird Opening: Lasker Gambit", "1. f4 e5 2. fxe5 f6"],
  ["schulze-muller-gambit", "King's Pawn Game: Schulze-Müller Gambit", "1. e4 e5 2. Nf3 Nc6 3. Nxe5 Nxe5 4. d4"],
  // 76-99: most-played gambits not yet covered, ranked by games reaching the root in a ~110k-game
  // sample of the 2026-11 dump. Skipped: non-gambits, sub-lines of the trees above, "Accepted" names.
  ["busch-gass-gambit", "King's Pawn Game: Busch-Gass Gambit", "1. e4 e5 2. Nf3 Bc5"],
  ["ross-gambit", "Zukertort Opening: Ross Gambit", "1. Nf3 e5"],
  ["steinitz-countergambit", "Queen's Pawn Game: Accelerated London System, Steinitz Countergambit", "1. d4 d5 2. Bf4 c5"],
  ["duras-gambit", "Duras Gambit", "1. e4 f5"],
  ["vienna-max-lange-gambit", "Vienna Gambit, with Max Lange Defense", "1. e4 e5 2. Nc3 Nc6 3. f4"],
  ["kiddie-countergambit", "King's Pawn Game: Wayward Queen Attack, Kiddie Countergambit", "1. e4 e5 2. Qh5 Nf6"],
  ["italian-rosentreter-gambit", "Italian Game: Rosentreter Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d4"],
  ["greco-gambit", "Italian Game: Classical Variation, Greco Gambit, Traditional Line", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4"],
  ["omega-gambit", "Indian Defense: Omega Gambit", "1. d4 Nf6 2. e4"],
  ["french-marshall-gambit", "French Defense: Marshall Gambit", "1. e4 e6 2. d4 d5 3. Nc3 c5"],
  ["bishops-ponziani-gambit", "Bishop's Opening: Ponziani Gambit", "1. e4 e5 2. Bc4 Nf6 3. d4"],
  ["von-der-lasa-gambit", "Center Game: von der Lasa Gambit", "1. e4 e5 2. d4 exd4 3. Bc4"],
  ["chigorin-irish-gambit", "Queen's Pawn Game: Chigorin Variation, Irish Gambit", "1. d4 d5 2. Nc3 c5"],
  ["beyer-gambit", "King's Pawn Game: Beyer Gambit", "1. e4 e5 2. d4 d5"],
  ["halasz-mcdonnell-gambit", "Center Game: Halasz-McDonnell Gambit", "1. e4 e5 2. d4 exd4 3. f4"],
  ["leonhardt-gambit", "Scandinavian Defense: Main Line, Leonhardt Gambit", "1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. b4"],
  ["philidor-morphy-gambit", "Philidor Defense: Morphy Gambit", "1. e4 e5 2. Nf3 d6 3. d4 exd4 4. Bc4"],
  ["omaha-gambit", "Vienna Game: Omaha Gambit", "1. e4 e5 2. Nc3 d6 3. f4"],
  ["borg-gambit", "Borg Defense: Borg Gambit", "1. d4 g5"],
  ["ponziani-steinitz-gambit", "Italian Game: Two Knights Defense, Ponziani-Steinitz Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Nxe4"],
  ["khan-gambit", "Bishop's Opening: Khan Gambit", "1. e4 e5 2. Bc4 d5"],
  ["italian-albin-gambit", "Italian Game: Classical Variation, Albin Gambit", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. c3"],
  ["milner-barry-gambit", "French Defense: Advance Variation, Milner-Barry Gambit", "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3"],
  ["hubsch-gambit", "Queen's Pawn Game: Hübsch Gambit", "1. d4 Nf6 2. Nc3 d5 3. e4"],
];

const dir = new URL("../data/raw/openings/", import.meta.url);
const rows = ["a", "b", "c", "d", "e"].flatMap((f) => parseTsv(readFileSync(new URL(`${f}.tsv`, dir), "utf8")));

const list = PICKS.map(([id, name, pgn]) => {
  const row = rows.find((r) => r.name === name && r.pgn === pgn);
  if (!row) throw new Error(`${id}: "${name}" / "${pgn}" not in the Lichess openings list`);
  const root = pgnToSans(pgn);
  new Chess().loadPgn(pgn); // throws on an illegal move order
  // The side that made the last root move is the side playing the gambit.
  return { id, name, eco: row.eco, family: family(root), side: root.length % 2 ? "white" : "black", root };
});
if (new Set(list.map((g) => g.id)).size !== list.length) throw new Error("duplicate id");

writeFileSync(new URL("../data/gambit-list.json", import.meta.url), JSON.stringify(list, null, 1) + "\n");
console.log(`${list.length} gambits -> data/gambit-list.json`);
