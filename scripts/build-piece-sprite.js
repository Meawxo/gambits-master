// Builds the cm-chessboard piece sprite src/assets/pieces/celtic.svg from the 12 Celtic piece SVGs
// (Maurizio Monge, MIT, github.com/maurimo/chess-art; copies served by lichess-org/lila).
// Fetch them first into data/raw/pieces/celtic/ (wK.svg ... bP.svg):
//   for p in wK wQ wR wB wN wP bK bQ bR bB bN bP; do curl -sfLo data/raw/pieces/celtic/$p.svg \
//     https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/celtic/$p.svg; done
// Each file is wrapped as <g id="wk"><svg viewBox=... width=40 height=40> with every id and class prefixed,
// because the white and black files reuse the same gradient ids and class names with different colours.
import { readFileSync, writeFileSync } from "node:fs";

/** Prefix ids, id references and class names in one SVG, and size its root inside one 40x40 sprite tile. */
export function spriteTile(svg, name) {
  const p = `${name}-`;
  let s = svg.replace(/<\?xml[^>]*>/, "").trim();
  s = s.replace(/\bid="([^"]+)"/g, `id="${p}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`)
    .replace(/\b((?:xlink:)?href)="#([^"]+)"/g, `$1="#${p}$2"`)
    .replace(/\bclass="([^"]+)"/g, (_, c) => `class="${c.trim().split(/\s+/).map((x) => p + x).join(" ")}"`)
    .replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (_, a, css) => `<style${a}>${css.replace(/\.([A-Za-z_][\w-]*)/g, `.${p}$1`)}</style>`);
  // Root <svg ...>: keep viewBox, drop its id and size, place it as a 40x40 tile.
  s = s.replace(/<svg\b([^>]*)>/, (_, attrs) => {
    const vb = /viewBox="([^"]+)"/.exec(attrs)?.[1];
    if (!vb) throw new Error(`${name}: no viewBox`);
    return `<svg x="2" y="2" width="36" height="36" viewBox="${vb}">`; // small margin so pieces don't cover the coordinates
  });
  return `<g id="${name}">${s}</g>`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const dir = new URL("../data/raw/pieces/celtic/", import.meta.url);
  const tiles = ["wK", "wQ", "wR", "wB", "wN", "wP", "bK", "bQ", "bR", "bB", "bN", "bP"]
    .map((f) => spriteTile(readFileSync(new URL(`${f}.svg`, dir), "utf8"), f.toLowerCase()));
  const out = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Celtic chess pieces by Maurizio Monge, https://github.com/maurimo/chess-art
     MIT License, Copyright (c) Maurizio Monge. See CREDITS.md for the full notice.
     Combined into a cm-chessboard sprite by scripts/build-piece-sprite.js. -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="40" height="40" viewBox="0 0 40 40">
${tiles.join("\n")}
</svg>
`;
  writeFileSync(new URL("../src/assets/pieces/celtic.svg", import.meta.url), out);
  console.log(`src/assets/pieces/celtic.svg: ${tiles.length} pieces, ${out.length} bytes`);
}
