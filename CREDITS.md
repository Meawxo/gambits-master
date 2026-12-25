# Credits

Every dependency, dataset and asset used by the app, with its license. Add an entry before adding the item.

| Item | Source | License | Shipped? |
|---|---|---|---|
| chess.js | github.com/jhlywa/chess.js | BSD-2-Clause | yes |
| cm-chessboard | github.com/shaack/cm-chessboard (Stefan Haack) | MIT | yes |
| Chess pieces ("standard" sprite in cm-chessboard) | Wikimedia Commons, by [Cburnett](https://en.wikipedia.org/wiki/User:Cburnett) and [Rfc1394](https://en.wikipedia.org/wiki/User:Rfc1394), modified by Stefan Haack | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | yes |
| Opening names and moves | github.com/lichess-org/chess-openings | CC0-1.0 | as derived data |
| Game statistics | database.lichess.org | CC0 | as derived data |
| App icon (`public/icon.svg`) | own work for this project | MIT (project license) | yes |
| Vite, Vitest | vitejs | MIT | no (dev only) |
| zstd (system CLI, used to decompress Lichess dumps) | facebook/zstd | BSD-3-Clause | no (pipeline only) |
| TypeScript | Microsoft | Apache-2.0 | no (dev only) |

Do not use cm-chessboard's `staunty` piece set: it is CC BY-NC-SA 4.0 (non-commercial).

Project code: MIT (see `LICENSE`). Bundled third-party items keep their own licenses above; the piece images stay CC BY-SA 3.0.
