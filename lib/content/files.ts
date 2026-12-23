/** 스크립트와 테스트가 쓰는 콘텐츠 읽기. 번들러 없이 Node가 content/items 폴더를 직접 읽는다. */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { collectItems } from "./collect.ts";
import type { Item } from "./types.ts";

export const ITEMS_DIR = join(import.meta.dirname, "../../content/items");

export const itemFiles = (): string[] =>
  readdirSync(ITEMS_DIR)
    .filter((name) => name.endsWith(".ts"))
    .sort();

/** 파일 하나를 읽는다. 문법 오류, slug 불일치는 예외가 된다. */
export async function readItem(file: string): Promise<Item> {
  const loaded = (await import(pathToFileURL(join(ITEMS_DIR, file)).href)) as { default?: unknown };
  return collectItems({ [file]: loaded.default })[0];
}

const APP_DIR = join(import.meta.dirname, "../../app");

/** 맨 위 단계의 화면 주소(예: "/", "/feedback"). 알림판 검사가 쓴다. 콘텐츠 화면(/t/<slug>)은 따로 본다. */
export const appRoutes = (): string[] => [
  "/",
  ...readdirSync(APP_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(APP_DIR, entry.name, "page.tsx")))
    .map((entry) => `/${entry.name}`)
    .sort(),
];
