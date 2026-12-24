/**
 * 여러 화면이 함께 쓰는 Tailwind 클래스. 서버와 클라이언트 컴포넌트 어디서나 쓴다.
 *
 * 누르는 것과 장식의 규칙
 * - 누르는 것은 채운 버튼(ink, spicy, kakao)이나 키 버튼(흰 바탕, 2px 테두리)이고, 둘 다 아래에 3px 그림자가 있다.
 *   높이는 56px, 작은 것은 48px이다. 줄글 속 링크는 밑줄로 보인다.
 * - 장식(딱지, 도장, 사건 번호)에는 그림자도 채운 바탕도 쓰지 않는다. 점선 테두리나 작은 글자로만 그린다.
 */

export type ButtonVariant = "ink" | "key" | "spicy" | "kakao";
export type ButtonSize = "lg" | "sm";

const BUTTON: Record<ButtonVariant, string> = {
  /** 화면에서 가장 중요한 일. 한 화면에 하나가 기본이다(사건 카드 목록은 카드마다 하나). */
  ink: "bg-ink text-paper shadow-[0_3px_0_var(--ink-deep)] not-disabled:hover:bg-ink-hover",
  /** 그 밖의 버튼 */
  key: "border-2 border-ink bg-paper text-ink shadow-[0_3px_0_var(--ink)] not-disabled:hover:bg-desk",
  /** 매운맛(추가 증거)에만 */
  spicy: "bg-spicy text-paper shadow-[0_3px_0_var(--spicy-ink)]",
  kakao: "bg-kakao text-kakao-ink shadow-[0_3px_0_var(--kakao-deep)]",
};

const SIZE: Record<ButtonSize, string> = {
  lg: "min-h-14 w-full rounded-[14px] px-4 py-3 text-[1.0625rem]",
  sm: "min-h-12 rounded-xl px-4 py-2 text-[0.9375rem]",
};

/** 누르면 그림자만큼 내려앉는다. 자리는 그대로라 옆이 밀리지 않는다. */
const PRESS =
  "transition-[background-color,translate,box-shadow] duration-75 not-disabled:active:translate-y-[3px] not-disabled:active:shadow-none disabled:cursor-default disabled:opacity-50";

/** 버튼과 버튼 모양 링크. lg는 가로를 꽉 채우고 sm은 글자만큼이다. */
export const buttonClass = (variant: ButtonVariant = "ink", size: ButtonSize = "lg"): string =>
  `inline-flex items-center justify-center gap-2 text-center leading-[1.3] font-extrabold tracking-[-0.02em] no-underline ${SIZE[size]} ${PRESS} ${BUTTON[variant]}`;

/** 글자만 있는 링크·버튼. 누르는 자리는 44px */
export const TEXT_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-1 text-base font-bold underline-offset-4 hover:underline disabled:cursor-default disabled:opacity-0";

/** 한 단짜리 화면의 폭 */
export const COLUMN = "mx-auto w-full max-w-[560px] px-4";

/** 책상 위의 종이 한 장. 누르는 것이 아니라서 그림자가 없다. */
export const SHEET = "rounded-2xl border border-line bg-paper";

/** 작은 딱지(장식). 색은 쓰는 쪽에서 text-, border-로 바꾼다. */
export const MARK = "inline-block rounded border border-dashed border-current px-1.5 text-xs leading-[1.6] font-bold";
