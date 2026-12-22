/**
 * 색 계산. 화면·캔버스 카드·OG 이미지가 함께 쓴다.
 * 캔버스와 OG 렌더러는 CSS `color-mix()`를 믿을 수 없어서 미리 계산한 #RRGGBB를 넘긴다.
 */

const HEX = /^#[0-9a-f]{6}$/i;

/** 이모지 칸 바탕에 섞는 콘텐츠 색 비율 */
export const EMOJI_TILE_MIX = 0.16;
/** 결과 카드 바탕에 섞는 결과 색 비율 */
export const RESULT_CARD_MIX = 0.22;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function channels(hex: string): [number, number, number] {
  if (!isHexColor(hex)) throw new TypeError(`#RRGGBB 형식이 아니에요: ${hex}`);
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
}

const toHex = (value: number) => Math.round(value).toString(16).padStart(2, "0").toUpperCase();

/**
 * `hex`를 `ratio`만큼, 나머지를 흰색으로 섞는다. CSS `color-mix(in srgb, hex ratio, #fff)`와 같다.
 * @param ratio 0~1. 0이면 흰색, 1이면 원래 색
 * @returns 대문자 #RRGGBB
 */
export function mixWithWhite(hex: string, ratio: number): string {
  const amount = Math.min(1, Math.max(0, ratio));
  return `#${channels(hex)
    .map((value) => toHex(value * amount + 255 * (1 - amount)))
    .join("")}`;
}

/** WCAG 상대 휘도 */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 대비. 1~21 */
export function contrastRatio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
