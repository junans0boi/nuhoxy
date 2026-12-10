/**
 * 여러 화면이 함께 쓰는 Tailwind 클래스 모음. 서버·클라이언트 컴포넌트 어디서나 가져다 쓴다.
 * 쓰는 법은 docs/design.md.
 */

export type ButtonVariant = "primary" | "secondary" | "kakao";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl border px-[18px] text-center font-bold no-underline transition-colors duration-[120ms] disabled:cursor-default disabled:opacity-50";

const BUTTON_SIZE = {
  /** 목업 .btn: 높이 50px, 15px */
  md: "min-h-[50px] text-[15px] leading-[1.3]",
  /** 목업 .btn.big: 높이 58px, 17px. 화면의 가장 중요한 한 동작 */
  lg: "min-h-[58px] px-[26px] text-[17px] leading-[1.3]",
} as const;

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary:
    "border-text-primary bg-text-primary text-bg not-disabled:hover:border-primary-hover not-disabled:hover:bg-primary-hover",
  secondary: "border-border bg-bg text-text-primary not-disabled:hover:bg-surface",
  kakao: "border-kakao bg-kakao text-kakao-text not-disabled:hover:border-kakao-hover not-disabled:hover:bg-kakao-hover",
};

/**
 * 버튼·버튼 모양 링크의 클래스.
 * @param block true(기본)면 가로를 꽉 채운다. 나란히 놓을 때는 false
 */
export function buttonClass(
  variant: ButtonVariant = "primary",
  { size = "md", block = true }: { size?: keyof typeof BUTTON_SIZE; block?: boolean } = {},
): string {
  return `${BUTTON_BASE} ${BUTTON_SIZE[size]} ${BUTTON_VARIANT[variant]}${block ? " w-full" : ""}`;
}

/** 주 버튼: 검은 바탕, 흰 글자. 화면에 하나 */
export const PRIMARY_BUTTON = buttonClass("primary");
/** 보조 버튼: 흰 바탕, 회색 선 */
export const SECONDARY_BUTTON = buttonClass("secondary");
/** 카카오톡 공유 버튼: 노란 바탕(#FEE500), 짙은 글자 */
export const KAKAO_BUTTON = buttonClass("kakao");

/** 한 줄 입력 칸. 테두리는 바탕에서 3:1 이상(field-border) */
export const FIELD =
  "min-h-12 w-full rounded-xl border border-field-border bg-bg px-3.5 py-3 text-base font-normal text-text-primary placeholder:text-text-muted";
