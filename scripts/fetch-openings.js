// Downloads the lichess chess-openings TSVs (CC0) to data/raw/openings/. Re-runnable.
import { mkdirSync, writeFileSync } from "node:fs";

const dir = new URL("../data/raw/openings/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const f of ["a", "b", "c", "d", "e"]) {
  const url = `https://raw.githubusercontent.com/lichess-org/chess-openings/master/${f}.tsv`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  writeFileSync(new URL(`${f}.tsv`, dir), await res.text());
  console.log(`saved ${f}.tsv`);
}
