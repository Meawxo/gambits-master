# Credits

Every dependency, dataset and asset used by the app, with its license. Add an entry before adding the item.

| Item | Source | License | Shipped? |
|---|---|---|---|
| chess.js | github.com/jhlywa/chess.js | BSD-2-Clause | yes |
| cm-chessboard | github.com/shaack/cm-chessboard (Stefan Haack) | MIT | yes |
| Chess pieces ("standard" sprite in cm-chessboard) | Wikimedia Commons, by [Cburnett](https://en.wikipedia.org/wiki/User:Cburnett) and [Rfc1394](https://en.wikipedia.org/wiki/User:Rfc1394), modified by Stefan Haack | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | no (replaced by Celtic) |
| Chess pieces "Celtic" (`src/assets/pieces/celtic.svg`, built by `scripts/build-piece-sprite.js`) | Maurizio Monge, github.com/maurimo/chess-art (files via lichess-org/lila) | MIT (notice below) | yes |
| Opening names and moves | github.com/lichess-org/chess-openings | CC0-1.0 | as derived data |
| Game statistics | database.lichess.org | CC0 | as derived data |
| App icon (`public/icon.svg`) | own work for this project | MIT (project license) | yes |
| Vite, Vitest | vitejs | MIT | no (dev only) |
| zstd (system CLI, used to decompress Lichess dumps) | facebook/zstd | BSD-3-Clause | no (pipeline only) |
| TypeScript | Microsoft | Apache-2.0 | no (dev only) |

Do not use cm-chessboard's `staunty` piece set: it is CC BY-NC-SA 4.0 (non-commercial).

Project code: MIT (see `LICENSE`). Bundled third-party items keep their own licenses above; the piece images stay CC BY-SA 3.0.

## Celtic pieces license

MIT License

Copyright (c) Maurizio Monge

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
