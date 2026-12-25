# Project rules: Gambits Master

See README.md for the idea and features.

## Hard rules
1. **No cheating features.** No live engine in the app, and no reading moves from live games (no Lichess or Chess.com game import while a game is running). All analysis is precomputed and stored as data. Positions outside the gambit tree show "out of book."
2. **No copied assets.** Don't use Chess.com (or any other site's) piece sets, board images or sounds. Use only openly licensed assets and credit them in `CREDITS.md`.
3. **Offline-first.** The app must work with no network once loaded. No runtime API calls for chess data.
4. **No server in v1.** Static files only (HTML/JS/JSON). Progress lives in on-device storage.
5. **Check licenses before adding anything.** Every dependency or asset gets its license checked. Don't add GPL code unless the project has decided to be open source.

## Data
- Raw downloads go in `data/raw/` and are never committed (too large; add to .gitignore).
- Processing scripts go in `scripts/`. They must be re-runnable and produce the same output.
- App data goes in `data/gambits/`, one JSON file per gambit.
- Only the scripts write the generated stats. Hand-written notes are kept separate from them, so re-running a script never overwrites notes.
- Move notation: SAN for display; FEN as the position key.

## Code
- Keep it small: no dependency for something a few lines can do.
- Board rules come from chess.js. Don't write our own move validation.
- New logic (tree building, stats aggregation, filters) gets at least one small test.

## Content
- Moves and stats for all gambits; full notes are added gradually, most popular gambits first.
- Before adding a gambit, check its name and move order against the Lichess openings list.
