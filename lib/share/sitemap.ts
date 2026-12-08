/** sitemap에 올리는 주소(A8). 개인 트리 주소와 진행·개인 결과 화면은 넣지 않는다. */
import type { Test } from "../tests/types.ts";

const FIXED = ["/", "/tree", "/about", "/privacy", "/terms", "/contact"];

/** 오픈 일정(lib/launch.ts)의 키와 주소. 열린 것만 올린다. */
const SCHEDULED: Record<string, string> = { fortune: "/fortune", minority: "/t/minority" };

/** tests는 이미 열린 테스트만 담은 목록이다. */
export const sitemapPaths = (tests: readonly Test[], isOpen: (key: string) => boolean = () => true): string[] => [
  ...FIXED,
  ...Object.entries(SCHEDULED)
    .filter(([key]) => isOpen(key))
    .map(([, path]) => path),
  ...tests.flatMap((test) => [`/t/${test.slug}`, ...test.results.map((result) => `/r/${test.slug}/${result.key}`)]),
];
