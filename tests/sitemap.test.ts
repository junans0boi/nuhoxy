import assert from "node:assert/strict";
import { test } from "node:test";
import { sitemapPaths } from "../lib/share/sitemap.ts";

test("소개 화면만 올리고 문항과 결과 화면은 뺀다", () => {
  const paths = sitemapPaths([{ slug: "a" }, { slug: "b" }]);
  assert.deepEqual(paths.filter((path) => path.startsWith("/t/")), ["/t/a", "/t/b"]);
  assert.ok(paths.includes("/") && paths.includes("/privacy"));
  assert.equal(new Set(paths).size, paths.length);
});
