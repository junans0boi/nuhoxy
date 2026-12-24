/**
 * 여러 화면이 함께 쓰는 Tailwind 클래스. 서버와 클라이언트 컴포넌트 어디서나 쓴다.
 *
 * 눈이 갈 곳을 하나로 모으는 규칙
 * - 잉크로 채운 버튼은 한 화면에 하나다. 그 화면에서 가장 중요한 일에만 쓴다.
 * - 그 밖의 버튼은 흰 바탕에서는 옅은 칸(key), 색 면 위에서는 흰 칸(white)이다. 테두리와 그림자를 두지 않는다.
 * - 색 면은 편 하나에 하나다(lib/content/topics.ts의 fill). 그 안에 다른 색 면이나 상자를 또 넣지 않는다.
 * - 딱지와 번호 같은 덧글은 칠하지 않은 작은 글자로만 적는다. 채운 칸은 누르는 것이거나 한 화면의 주인공이다.
 */

export type ButtonVariant = "ink" | "key" | "white" | "kakao";
export type ButtonSize = "lg" | "sm";

const BUTTON: Record<ButtonVariant, string> = {
  ink: "bg-ink text-paper not-disabled:hover:bg-ink-hover not-disabled:active:bg-ink-hover",
  key: "bg-soft text-ink not-disabled:hover:bg-line not-disabled:active:bg-line",
  white: "bg-paper text-ink not-disabled:hover:bg-soft not-disabled:active:bg-line",
  kakao: "bg-kakao text-kakao-ink",
};

const SIZE: Record<ButtonSize, string> = {
  lg: "min-h-14 w-full rounded-[14px] px-4 py-3 text-[1.0625rem]",
  sm: "min-h-11 rounded-[11px] px-4 py-2 text-[0.9375rem]",
};

/** 버튼과 버튼 모양 링크. lg는 가로를 꽉 채우고 sm은 글자만큼이다. */
export const buttonClass = (variant: ButtonVariant = "ink", size: ButtonSize = "lg"): string =>
  `inline-flex items-center justify-center gap-2 text-center leading-[1.3] font-bold tracking-[-0.02em] no-underline transition-colors duration-100 disabled:cursor-default disabled:opacity-50 ${SIZE[size]} ${BUTTON[variant]}`;

/** 바탕 없는 작은 버튼. 머리막대와 진행 줄처럼 화면의 주인공이 아닌 곳에 쓴다. */
export const GHOST =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-[11px] px-2 text-[0.9375rem] font-semibold text-ink transition-colors duration-100 not-disabled:hover:bg-soft disabled:cursor-default disabled:opacity-30";

/** 글자만 있는 링크·버튼. 누르는 자리는 44px */
export const TEXT_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-1 text-base font-bold underline-offset-4 hover:underline disabled:cursor-default disabled:opacity-0";

/** 사건 카드를 늘어놓는 격자. 큰 글자에서는 한 줄에 하나로 내려간다. */
export const CARD_GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-2.5";

/** 한 단짜리 화면의 폭 */
export const COLUMN = "mx-auto w-full max-w-[560px] px-5";

/** 테두리를 두른 종이 한 장. 판정서와 입력 칸처럼 통째로 한 덩어리인 것에만 쓴다. */
export const SHEET = "rounded-2xl border border-line bg-paper";
