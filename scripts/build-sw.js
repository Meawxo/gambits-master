// Run after `vite build`: writes dist/sw.js, which precaches every file in dist/ (app shell + all gambit chunks).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** All files under dir as "./a/b.js" URLs, sorted, sw.js itself excluded. */
export function precacheList(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => "./" + relative(dir, join(e.parentPath, e.name)).split(sep).join("/"))
    .filter((u) => u !== "./sw.js")
    .sort();
}

/** Service worker source. The cache name hashes the file contents, so any rebuild that changes a file replaces the cache. */
export function swSource(dir) {
  const files = precacheList(dir);
  const hash = createHash("sha256");
  for (const f of files) hash.update(f).update(readFileSync(join(dir, f)));
  const cache = `gambits-${hash.digest("hex").slice(0, 12)}`;
  return `const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(["./", ...files])};
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // ignoreVary: hosts send "Vary: Origin" and module scripts carry an Origin header, so a plain match misses.
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(e.request)));
});
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? "dist";
  writeFileSync(join(dir, "sw.js"), swSource(dir));
  console.log(`${dir}/sw.js: ${precacheList(dir).length} files precached`);
}
