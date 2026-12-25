import { expect, test } from "vitest";
import { spriteTile } from "./build-piece-sprite.js";

test("spriteTile prefixes ids, references and classes, and fits the root inside a 40x40 tile", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" id="knight" viewBox="0 0 933 933"><style>.base{fill:url(#g)}.stroke-color{stroke:#000;opacity:0.5}</style>
<defs><linearGradient id="g" xlink:href="#fill"/></defs><path class="base stroke-color" fill="url(#g)"/></svg>`;
  const out = spriteTile(svg, "wn");
  expect(out.startsWith('<g id="wn"><svg x="2" y="2" width="36" height="36" viewBox="0 0 933 933">')).toBe(true);
  expect(out).toContain('id="wn-g"');
  expect(out).toContain('xlink:href="#wn-fill"');
  expect(out).toContain('class="wn-base wn-stroke-color"');
  expect(out).toContain(".wn-base{fill:url(#wn-g)}.wn-stroke-color{stroke:#000;opacity:0.5}"); // 0.5 untouched
  expect(out).not.toContain('id="knight"');
});
