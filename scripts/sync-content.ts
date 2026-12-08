/** 빌드 전에 Notion 콘텐츠를 읽어 캐시 파일로 남긴다(D6). 실패해도 빌드는 계속한다. */
import { rmSync, writeFileSync } from "node:fs";
import { Client } from "@notionhq/client";
import { NOTION_CACHE } from "../lib/tests/catalog.ts";
import { loadNotionContent } from "../lib/tests/notion.ts";

// 이전 빌드의 내용이 남아 있으면 안 된다.
rmSync(NOTION_CACHE, { force: true });

const content = await loadNotionContent(
  process.env,
  (token) => new Client({ auth: token, timeoutMs: 20_000 }),
  (message) => console.warn(`[content] ${message}`),
);

if (content) {
  writeFileSync(NOTION_CACHE, JSON.stringify(content));
  console.log(`[content] Notion에서 테스트 ${content.tests.length}개, 숨김 ${content.hidden.length}개를 읽었습니다.`);
}
