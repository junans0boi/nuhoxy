/**
 * 형식(kind) 하나가 채우는 칸. 형식마다 kinds/<kind>/ 폴더를 갖고, 그 안의 index.ts가
 * `export default defineKind<...>({ ... })`를 내보내면 저절로 등록된다(kinds/registry.ts).
 * 폴더가 없는 형식의 콘텐츠는 목록, 주소, sitemap에서 빠진다.
 */
import type { ComponentType } from "react";
import type { Item } from "@/lib/content/types";

export interface KindModule<T extends Item> {
  /** 폴더 이름과 같다. */
  kind: T["kind"];
  /** 사건 카드와 소개 화면의 짧은 사실들. 마지막은 늘 걸리는 시간이다(소개 화면이 그렇게 읽는다). 예: ["10문항", "1분"] */
  facts: (item: T) => string[];
  /** 소개 화면의 시작 버튼 자리. 비우면 "테스트 시작"이 /play로 보낸다. */
  Start?: ComponentType<{ item: T }>;
  /** /t/[slug]/play 전체. 서버 컴포넌트로 두고, 브라우저에는 필요한 칸만 넘긴다. */
  Play: ComponentType<{ item: T }>;
  /** /t/[slug]/r/[key] 전체. 보통 components/result/ResultScreen을 쓴다. */
  Result: ComponentType<{ item: T; result: T["results"][number] }>;
}

export const defineKind = <T extends Item>(module: KindModule<T>): KindModule<T> => module;
