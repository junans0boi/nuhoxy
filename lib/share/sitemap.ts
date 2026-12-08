/** sitemap에 올리는 주소(A8). 개인 트리 주소와 진행·개인 결과 화면은 넣지 않는다. */
import type { Test } from "../tests/types.ts";

const FIXED = ["/", "/fortune", "/tree", "/t/minority", "/about", "/privacy", "/terms", "/contact"];

export const sitemapPaths = (tests: readonly Test[]): string[] => [
  ...FIXED,
  ...tests.flatMap((test) => [`/t/${test.slug}`, ...test.results.map((result) => `/r/${test.slug}/${result.key}`)]),
];
