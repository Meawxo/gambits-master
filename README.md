# Gambits Master

A study tool for chess gambits. Pick a gambit, play through it on an interactive board, and see every common reply, plus the traps and ideas for each one.

## Core idea
- **Gambit tree:** make a move and the board shows the next possible moves and gambit lines that branch from that position.
- **Opportunities:** at each position, notes explain what to do if the opponent plays X or Y (traps, main ideas, punishing mistakes).
- **Rating filter:** see how players at each rating level actually respond, e.g. "below 1000, 60% of opponents fall for this," and find which gambits work best at your level.
- **Study only, not a cheating tool:** all analysis is prepared in advance. No live engine, and no connection to games in progress.

## Features (v1)
- 99 gambits with moves and rating stats; notes for the first 75 (deepest for the most played)
- Interactive board with a Chess.com-like feel: green/cream board, legal-move dots, arrows, last-move highlights, drag and drop
- Move history panel (two columns, click a move to jump back to it)
- Search gambits by name
- Filters: by rating range and by opening family (Sicilian, 1.e4 e5, 1.d4, ...)
- Progress saved on the device

## Later
- Offline app for phone and PC (PWA first; Capacitor or Tauri only if app store versions are needed)
- Accounts and syncing across devices (the only reason to add a server)
- Notes for all gambits

## Data sources (downloaded once and bundled with the app, no APIs)
| What | Source | License |
|---|---|---|
| Gambit names and moves | github.com/lichess-org/chess-openings | CC0 (verified) |
| Rating stats | database.lichess.org (monthly game dumps) | CC0 (verified) |
| Trap evaluations | Stockfish, run offline by our script | GPL (tool only, not shipped) |
| Pieces | Cburnett set from Wikimedia, as bundled in cm-chessboard (`standard.svg`) | CC BY-SA 3.0, credited in CREDITS.md |

Pipeline: `Lichess files` → `scripts (run once)` → `data/*.json` → `bundled in the app`.

## Starting gambit list
- **White:** King's, Evans, Danish, Smith-Morra, Scotch, Göring, Queen's, Blackmar-Diemer, Vienna, Halloween, Wing (Sicilian), Halasz, Morphy (Sicilian)
- **Black:** From's, Englund, Albin, Budapest, Benko, Stafford, Latvian, Elephant, Schliemann, Icelandic, Rousseau, Marshall (Sicilian)
- Fill the rest (99 total) from the Lichess openings list (filter by "Gambit"); see `scripts/pick-gambits.js`

## Decisions
- Board library: `cm-chessboard` (MIT). `chessground` was rejected because it is GPL.
- Framework: plain TypeScript, built with Vite, tested with Vitest. No React.
- Scripts: Node + chess.js (same rules library as the app).

## Development
```sh
npm install
npm run dev    # local dev server
npm test       # unit tests
npm run build  # type-check + static build to dist/, then scripts/build-sw.js writes dist/sw.js
npm run preview  # serve dist/ locally (the service worker only runs in the build)
```

Deploy: upload `dist/` to any static host (GitHub Pages, Netlify, Cloudflare Pages, a plain web server). Paths are relative, so a subfolder works too. The host must use HTTPS (or localhost) for the service worker. After one online visit the app works with no network: `dist/sw.js` precaches every built file, including all gambit data.

Data pipeline (needs `curl` and `zstd`; outputs go to `data/`, raw files to `data/raw/`):
```sh
node scripts/fetch-openings.js   # lichess chess-openings TSVs
node scripts/pick-gambits.js     # data/gambit-list.json, checked against the TSVs
curl -s https://database.lichess.org/standard/lichess_db_standard_rated_2026-11.pgn.zst \
  | zstd -dc | node scripts/aggregate-stats.js - --max-games 5000000   # data/raw/stats.json
node scripts/build-tree.js --min-n 20   # data/gambits/<id>.json
node scripts/summarize.js               # data/gambit-summary.json (best-for-rating) + data/gambit-traits.json (plan filters)
```
