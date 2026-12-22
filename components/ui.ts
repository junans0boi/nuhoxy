/** 여러 화면이 함께 쓰는 Tailwind 클래스. 서버와 클라이언트 컴포넌트 어디서나 쓴다. */

export type ButtonVariant = "ink" | "soft" | "white" | "kakao";

const BUTTON: Record<ButtonVariant, string> = {
  /** 화면에 하나뿐인 주 버튼. 색 바탕과 흰 종이 모두에 쓴다. */
  ink: "bg-ink text-paper not-disabled:hover:bg-ink-hover",
  /** 흰 종이 위 보조 버튼 */
  soft: "bg-soft text-ink not-disabled:hover:bg-line",
  /** 색 바탕 위 보조 버튼 */
  white: "bg-paper text-ink not-disabled:hover:bg-soft",
  kakao: "bg-kakao text-kakao-ink",
};

/** 버튼과 버튼 모양 링크. 높이 56px, 가로를 꽉 채운다. */
export const buttonClass = (variant: ButtonVariant = "ink"): string =>
  `flex min-h-14 w-full items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-center text-[1.0625rem] leading-[1.3] font-extrabold no-underline transition-[background-color,transform] duration-100 not-disabled:active:scale-[0.98] disabled:cursor-default disabled:opacity-50 ${BUTTON[variant]}`;

/** 글자만 있는 링크·버튼. 누르는 자리는 44px */
export const TEXT_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-1 text-base font-bold underline-offset-4 hover:underline disabled:cursor-default disabled:opacity-0";

/** 한 단짜리 화면의 폭 */
export const COLUMN = "mx-auto w-full max-w-[560px] px-[18px]";
