/**
 * OG 이미지의 이모지 그림. 이미지 생성기는 이모지를 외부에서 받아 오므로,
 * 저장소에 둔 SVG(lib/og/emoji/)를 data 주소로 넘긴다. 없으면 null(칸을 그리지 않는다).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const EMOJI_DIR = join(process.cwd(), "lib/og/emoji");

/** Twemoji 파일 이름: 코드 포인트를 소문자 16진수로 잇는다. ZWJ가 없으면 FE0F를 뺀다. */
export function emojiFileName(emoji: string): string {
  const points = Array.from(emoji.trim(), (char) => char.codePointAt(0)!);
  const kept = points.includes(0x200d) ? points : points.filter((point) => point !== 0xfe0f);
  return `${kept.map((point) => point.toString(16)).join("-")}.svg`;
}

export async function emojiSrc(emoji: string | undefined): Promise<string | null> {
  if (!emoji?.trim()) return null;
  try {
    const svg = await readFile(join(/* turbopackIgnore: true */ EMOJI_DIR, emojiFileName(emoji)));
    return `data:image/svg+xml;base64,${svg.toString("base64")}`;
  } catch {
    return null;
  }
}
