/**
 * 색은 모두 여기서 나온다. 콘텐츠 색 8개는 lib/content/types.ts의 COLORS이고,
 * 나머지(글자, 종이, 선)는 아래에 있다.
 *
 * - 화면: 루트 레이아웃이 `cssVariables()`를 <html>에 붙이고, globals.css가 그 변수를 Tailwind 색으로 잇는다.
 *   주제마다 달라지는 색은 lib/content/topics.ts의 TOPICS를 style로 준다.
 * - 저장 이미지와 OG 이미지: 이 값을 그대로 쓴다.
 */
import { COLORS, type Face } from "../content/types.ts";

export const BASE = {
  /** 글자, 테두리, 주 버튼. 색 위의 글자는 항상 이 색이다. */
  ink: "#15171C",
  /** 종이. 사건 카드와 판정서 */
  paper: "#FFFFFF",
  /** 책상. 종이가 놓이는 화면 바탕 */
  desk: "#F6F5F1",
  /** 책상과 종이 위의 옅은 칸. 누르는 것에는 쓰지 않는다. */
  soft: "#ECEAE3",
  /** 종이 위 선 */
  line: "#E3E1D9",
  /** 책상과 종이 위 보조 글자 */
  muted: "#5A5E67",
  /** 형광펜. 글자 아래와 고른 답에만 칠한다. 버튼 바탕이나 큰 면에는 쓰지 않는다. */
  hi: "#E9F542",
  "hi-soft": "#F6FAC0",
  /** 매운맛(추가 증거). 채운 버튼에는 흰 글자, 옅은 바탕에는 spicy-ink 글자 */
  spicy: "#D63615",
  "spicy-soft": "#FFEDE8",
  "spicy-ink": "#AE2A0D",
  /** 주 버튼에 마우스를 올렸을 때 */
  "ink-hover": "#30343D",
  /** 채운 버튼 아래의 그림자 */
  "ink-deep": "#000000",
  kakao: "#FEE500",
  "kakao-ink": "#191600",
  "kakao-deep": "#C9B400",
} as const;

/** 얼굴 몸 색 */
export const faceColor = (color: Face["color"]): string => (color === "white" ? BASE.paper : COLORS[color]);

/** `{ "--ink": "#15171C", "--red": "#FF7A70", ... }` */
export const cssVariables = (): Record<`--${string}`, string> =>
  Object.fromEntries(Object.entries({ ...BASE, ...COLORS }).map(([name, value]) => [`--${name}`, value]));
