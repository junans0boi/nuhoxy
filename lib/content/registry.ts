/**
 * 앱이 쓰는 콘텐츠 목록. 서버 컴포넌트에서만 쓴다(모든 콘텐츠가 들어 있어 브라우저로 보내면 무겁다).
 * 화면이 아직 없는 형식(kinds/<kind>가 없는 것)은 빠진다.
 */
import { BANNERS } from "@/content/banners";
import { itemModules } from "@/content/modules";
import { kindOf } from "@/kinds/registry";
import { pickSlides, type Slide } from "../home/banners.ts";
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

/**
 * 홈 맨 위 알림판에 지금 보일 포스터(content/banners.ts). 기간이 지난 것과 보이지 않는 편을 가리키는 것은 빠진다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 공개 예정 자리를 뺀다.
 */
export const getSlides = (): Slide[] =>
  pickSlides(BANNERS, Date.now(), isPreview() ? undefined : getUpcoming()[0], new Set(getItems().map((item) => item.slug)));
