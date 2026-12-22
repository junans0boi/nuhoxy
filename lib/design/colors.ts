/**
 * 색은 모두 여기서 나온다. 콘텐츠 색 8개는 lib/content/types.ts의 COLORS이고,
 * 나머지(글자, 종이, 선)는 아래에 있다.
 *
 * - 화면: 루트 레이아웃이 `cssVariables()`를 <html>에 붙이고, globals.css가 그 변수를 Tailwind 색으로 잇는다.
 *   콘텐츠마다 달라지는 바탕색은 `COLORS[item.color]`를 style로 준다.
 * - 저장 이미지와 OG 이미지: 이 값을 그대로 쓴다.
 */
import { COLORS, type Face } from "../content/types.ts";

export const BASE = {
  /** 글자, 얼굴 테두리, 주 버튼. 색 위의 글자는 항상 이 색이다. */
  ink: "#17171C",
  paper: "#FFFFFF",
  /** 흰 종이 위 보조 버튼과 칸 */
  soft: "#EFEFF3",
  /** 흰 종이 위 선 */
  line: "#DCDCE3",
  /** 흰 종이 위 보조 글자. 색 바탕에는 쓰지 않는다. */
  muted: "#5B5B66",
  /** 주 버튼에 마우스를 올렸을 때 */
  "ink-hover": "#33333D",
  kakao: "#FEE500",
  "kakao-ink": "#191600",
} as const;

/** 얼굴 몸 색 */
export const faceColor = (color: Face["color"]): string => (color === "white" ? BASE.paper : COLORS[color]);

/** `{ "--ink": "#17171C", "--red": "#FF7A70", ... }` */
export const cssVariables = (): Record<`--${string}`, string> =>
  Object.fromEntries(Object.entries({ ...BASE, ...COLORS }).map(([name, value]) => [`--${name}`, value]));
