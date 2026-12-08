/**
 * 게시할 테스트 목록. 서버 컴포넌트에서만 쓴다(파일을 읽는다).
 * Notion 내용은 빌드 직전에 만든 캐시 파일에서 읽어, 빌드의 모든 페이지가 같은 내용을 본다.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LOCAL_TESTS } from "../../content/tests/index.ts";
import { isLaunched } from "../launch.ts";
import { mergeTests, type NotionContent } from "./notion.ts";
import type { Test } from "./types.ts";

export const NOTION_CACHE = ".notion-cache.json";

function readCache(): NotionContent | null {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), NOTION_CACHE), "utf8")) as NotionContent;
  } catch {
    return null; // Notion을 쓰지 않거나 읽기에 실패한 빌드
  }
}

/** 오픈일이 지난 테스트만(lib/launch.ts). 목록·페이지·OG 이미지·sitemap이 모두 이 목록을 쓴다. */
export const getTests = (): Test[] => mergeTests(LOCAL_TESTS, readCache()).filter((test) => isLaunched(test.slug));

export const getTest = (slug: string): Test | undefined => getTests().find((test) => test.slug === slug);
