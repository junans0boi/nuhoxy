/**
 * 앱이 쓰는 콘텐츠 목록. 서버 컴포넌트에서만 쓴다(모든 콘텐츠가 들어 있어 브라우저로 보내면 무겁다).
 * 화면이 아직 없는 형식(kinds/<kind>가 없는 것)은 빠진다.
 */
import { itemModules } from "@/content/modules";
import { kindOf } from "@/kinds/registry";
import { upcoming, type NextUp } from "../home/next.ts";
import { collectItems } from "./collect.ts";
import { isPreview, visibleItems } from "./publish.ts";
import type { Item } from "./types.ts";

let items: readonly Item[] | undefined;

/**
 * 지금 보여 주는 콘텐츠 전부.
 * 처음 부를 때 만든다: 결과 화면이 다른 콘텐츠 목록을 그리느라 이 파일과 kinds가 서로를 불러온다.
 */
export function getItems(): readonly Item[] {
  items ??= visibleItems(collectItems(itemModules), Date.now(), isPreview()).filter((item) => kindOf(item) !== undefined);
  return items;
}

/** 홈의 "공개 예정" 목록: 승인됐지만 아직 열리지 않은 편을 여는 순서대로. 화면이 있는 형식만. */
export const getUpcoming = (): NextUp<Item>[] =>
  upcoming(collectItems(itemModules).filter((item) => kindOf(item) !== undefined), Date.now());

export const getItem = (slug: string): Item | undefined => getItems().find((item) => item.slug === slug);
