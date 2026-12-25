# Roadmap

Status: Phase 6 in progress (more gambits, review-style UI); v1 live at https://meawxo.github.io/gambits-master/

## Phase 0: Decisions and setup ✅ (done 2026-12-25)
- [x] `git init` (branch `main`), `.gitignore` excludes `data/raw/`
- [x] Board library: `cm-chessboard` (MIT)
- [x] Language: plain TypeScript + Vite
- [x] Scripts: Node + chess.js
- [x] Licenses checked and recorded in `CREDITS.md`
- [x] Test runner: Vitest (`npm test`)
- [x] Scaffold: `index.html` + `src/main.ts` draw the start position; `scripts/`, `data/gambits/`, `data/notes/` created

## Phase 1: Data pipeline (`scripts/`) ✅ (done 2026-12-25)
Goal: `data/gambits/<id>.json` for all 75 gambits (50 planned + 25 that branch off them), built by re-runnable scripts. Run order is in README.md.

1. [x] `fetch-openings`: download lichess `chess-openings` TSVs to `data/raw/`
2. [x] `pick-gambits`: curated list in the script, each name + move order checked against the TSVs, write `data/gambit-list.json` (id, name, ECO, family, side, root moves). Check each name and move order against the list (CLAUDE.md rule).
3. [x] `build-tree`: runs *after* `aggregate-stats` ("common replies" needs the counts). Walks 10 plies from each root, keeping moves with at least `--min-n` games. Key = FEN (first 4 fields), moves in SAN.
4. [x] `aggregate-stats`: stream a Lichess monthly PGN dump (`.zst`, about 30 GB) through `zstd -dc`, `--max-games` for a sample. Roots matched by move order. Count moves and results for each tree FEN in rating buckets by average Elo (<1000, 1000–1400, 1400–1800, 1800–2200, 2200+). Never load the whole file into memory.
5. [ ] `eval-traps` (optional for v1, deferred: no traps written yet): Stockfish run offline on trap positions; store only the eval numbers.
6. [x] Tests (`scripts/lib.test.js`): tree building, bucket aggregation, FEN normalisation (with a tiny fixture PGN)

JSON shape (draft):
```json
{
  "id": "smith-morra",
  "name": "Sicilian Defense: Smith-Morra Gambit",
  "eco": "B21",
  "family": "Sicilian",
  "side": "white",
  "root": ["e4", "c5", "d4", "cxd4", "c3"],
  "positions": {
    "<fen>": {
      "moves": {
        "dxc3": { "byRating": { "<1000": { "n": 812, "w": 0.48, "d": 0.04, "l": 0.48 } } }
      }
    }
  }
}
```
Shipped shape adds `games` (games reaching the root) and `source` ({games, minN}); w/d/l are from the gambit side's view; FEN keys have 4 fields.
Hand-written notes go in `data/notes/<id>.json`, keyed by FEN, so a script run never overwrites them.

## Phase 2: Core app (MVP) ✅ (done 2026-12-25)
- [x] Board: green/cream theme, legal-move dots, last-move highlight, drag and drop (chess.js checks the moves)
- [x] Gambit tree panel: next moves from the current FEN with game share and win rate; "out of book" when the FEN isn't in the tree
- [x] Move history (two columns, click a move to jump back)
- [x] Gambit picker with name search
- [x] Filters: rating bucket, opening family
- [x] Load the gambit JSON when it's opened (not all 50 at startup)

## Phase 3: Content and study features ✅ (done 2026-12-25)
- [x] Notes panel: traps, ideas, punishing mistakes for each position (`data/notes/<id>.json`: FEN key → `{line, text, arrows}`; `src/notes.test.ts` replays each `line` and checks it reaches its key)
- [x] Arrows for suggested ideas (from the notes, never computed live)
- [x] "Best gambits for your rating" view: `scripts/summarize.js` writes `data/gambit-summary.json` (root score per bucket); ranked by win + ½ draw, at least 100 games in the bucket
- [x] Full notes for the top 15 gambits by game count (Queen's, Englund, King's, Tennison, King's Knight, Elephant, Blackmar-Diemer, Danish, Smith-Morra, Hartlaub-Charlick, Scotch, Blackburne-Kloosterboer, Vienna, Albin, Stafford). Every trap line and claimed mate was checked with chess.js
- [x] Progress in `localStorage` (✓ on studied gambits, "seen N of M book positions")

## Phase 4: Offline and release (v1)
- [x] PWA: `public/manifest.webmanifest` + `public/icon.svg`; `scripts/build-sw.js` runs after `vite build` and writes `dist/sw.js`, which precaches every file in `dist/` (app shell + all 75 gambit chunks). The cache name is a content hash, so a new build replaces the old cache
- [x] Test with no network: headless Chromium, one online visit, then offline reload opens gambits from cache (found and fixed: hosts send `Vary: Origin`, so the cache lookup uses `ignoreVary`)
- [x] Static hosting: GitHub Pages at https://meawxo.github.io/gambits-master/ via `.github/workflows/deploy.yml` (tests, builds and deploys on every push to `main`). Offline check passed on the live site
- [x] `CREDITS.md` complete

## Phase 5: Deeper notes ✅ (done 2026-12-25)
- [x] The 30 most-played of the 60 gambits that had short notes: 3–6 notes each for the top 15, 2–4 for the next 15, placed on the most-played positions in each tree that had no note
- [x] Urusov, Jerome, Mason-Keres: one more note each (their trees are larger through transpositions)
- [x] The other 27 rare gambits keep 1 note: most of their trees are under 25 positions, so the root note covers what users see
- Every move written in the new text is checked by `src/notes.test.ts`

## Phase 6: More gambits and review-style UI (in progress)
- [x] 24 more gambits (99 total), picked by games reaching each root in a ~110k-game sample; skipped non-gambits, sub-lines of existing trees and "Accepted" names. Stats re-aggregated from the same 5M games: existing roots keep their game counts; a few moves gained games through transpositions into newly tracked positions
- [x] Dark three-column layout: gambit list (left), board with win-rate bar from game stats, not an engine (middle), coach notes bubble, move list and book moves (right)
- [x] White/Black/All side filter; flip-board button; picker shows "seen N" instead of a ✓ that looked like a selection mark
- [x] Plan filters: castling (0-0-0 / 0-0) and material given. `scripts/summarize.js` writes `data/gambit-traits.json` via `gambitTraits` (castling chance = move shares followed through the tree as probabilities; material = deficit still standing at the end of the most-played line). Cut-offs: 0-0-0 ≥ 5% of games, 0-0 ≥ 20%
- [x] Review-style arrows (thick semi-transparent orange, L-shaped for knights) and Celtic pieces (MIT; Chess.com's Neo set is proprietary, CLAUDE.md rule 2). Sprite built by `scripts/build-piece-sprite.js` from raw files in `data/raw/pieces/celtic/`
- [ ] Notes for the 24 new gambits
- [ ] User test pass and fixes

## Later (after v1)
- [x] Notes for all gambits (done 2026-12-25): the other 60 have 1–3 notes each (main idea, main lines, best replies, known traps), fewer than the top 15. `src/notes.test.ts` now also replays every move sequence written in note text and checks `+`/`#` marks with chess.js
- Capacitor/Tauri, only if app store builds are needed
- Accounts and sync (the only reason to add a server)

## Risks and open questions
- ~~cburnett pieces license~~: resolved. We use the Wikimedia copy bundled in cm-chessboard (CC BY-SA 3.0), not Lichess's copy (GPLv2+).
- **Dump size:** one month is about 30 GB compressed. Start with a sample (first N million games) and check that bucket counts are large enough before processing more.
- **Rare lines:** deep moves have few games in low-rating buckets. Set a minimum `n` and hide stats below it.
- ~~Name mismatches~~: settled. All found on Lichess. "Marshall (Sicilian)" is *Sicilian Defense: Marshall Counterattack*; From's Gambit is a Black gambit (README listed it under White).
- **Transpositions into a root** are not counted (roots matched by move order). Positions inside a tree are keyed by FEN, so transpositions there do merge.
- **"Queen's Gambit"** isn't a real material gambit and its tree is huge. Limit its depth or treat it as a special case.
