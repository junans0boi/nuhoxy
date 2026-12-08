import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import nextConfig from "../next.config.ts";
import { sitemapPaths } from "../lib/share/sitemap.ts";

test("모든 테스트와 결과가 sitemap에 있고 개인 화면은 없다", () => {
  const paths = sitemapPaths(LOCAL_TESTS);
  const results = LOCAL_TESTS.reduce((sum, item) => sum + item.results.length, 0);
  assert.equal(paths.filter((path) => path.startsWith("/r/")).length, results);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes("/tree"));
  assert.ok(!paths.some((path) => path.startsWith("/tree/") || path.startsWith("/api") || /\/(play|result)$/.test(path)));
});

test("트리 개별 주소는 헤더로도 색인에서 빼고 Referer를 남기지 않는다", async () => {
  const rules = await nextConfig.headers!();
  const header = (source: string, key: string) =>
    rules.find((rule) => rule.source === source)?.headers.find((item) => item.key === key)?.value;
  assert.equal(header("/tree/:path*", "Referrer-Policy"), "no-referrer");
  assert.equal(header("/tree/:id/:path*", "X-Robots-Tag"), "noindex, nofollow");
});
