import { expect, test } from "vitest";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { precacheList, swSource } from "./build-sw.js";

test("precache lists every built file except sw.js, and the cache name follows content", () => {
  const dir = mkdtempSync(join(tmpdir(), "sw-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<html>");
  writeFileSync(join(dir, "assets", "smith-morra-abc.js"), "x");
  writeFileSync(join(dir, "sw.js"), "old");
  expect(precacheList(dir)).toEqual(["./assets/smith-morra-abc.js", "./index.html"]);
  const before = swSource(dir);
  writeFileSync(join(dir, "index.html"), "<html>changed");
  expect(swSource(dir).match(/gambits-\w+/)[0]).not.toBe(before.match(/gambits-\w+/)[0]);
});
