/** 저장 이미지(1080×1920)의 배치. 캔버스 없이 계산해 테스트할 수 있다. 결과 화면 위쪽과 같은 그림이다. */
import { COLORS, type ColorKey, type Face } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import { SITE_HOST } from "../site.ts";

export interface CardSpec {
  /** 콘텐츠 제목 */
  eyebrow: string;
  /** 결과 이름. 가장 크게 보인다. */
  title: string;
  /** 결과의 한 줄 */
  say: string;
  color: ColorKey;
  face: Face;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
/** 스토리 화면의 위아래 버튼과 링크 스티커에 가리지 않게 글과 그림은 이 사이에만 둔다. */
export const CONTENT_TOP = 250;
export const CONTENT_BOTTOM = 1540;
export const MAX_TEXT_WIDTH = 920;

export type FontRole = "title" | "body";

/** x는 가운데, y는 줄의 세로 중앙 */
export interface TextOp {
  kind: "text";
  text: string;
  x: number;
  y: number;
  size: number;
  font: FontRole;
}

/** x, y는 왼쪽 위 */
export interface FaceOp {
  kind: "face";
  face: Face;
  x: number;
  y: number;
  size: number;
}

export interface CardLayout {
  background: string;
  ink: string;
  ops: (TextOp | FaceOp)[];
}

export type Measure = (text: string, size: number, font: FontRole) => number;

/** 띄어쓰기에서 줄을 바꾸고, 한 낱말이 너비를 넘을 때만 글자 단위로 자른다. */
export function wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && measure(line + char) > maxWidth) {
        lines.push(line);
        line = char;
      } else {
        line += char;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 줄 수는 그대로 두고 줄 길이를 고르게 한다. 마지막 줄에 한 낱말만 남지 않는다. */
export function balanceText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  let best = wrapText(text, maxWidth, measure);
  const count = best.length;
  for (let width = maxWidth * 0.95; width > maxWidth / 2; width -= maxWidth * 0.05) {
    const next = wrapText(text, width, measure);
    if (next.length > count) break;
    best = next;
  }
  return best;
}

/** 글이 길면 얼굴이 이보다 작아진다. */
const MAX_FACE = 640;

export function layoutCard(spec: CardSpec, measure: Measure): CardLayout {
  const center = CARD_WIDTH / 2;
  const text = (value: string, size: number, leading: number, font: FontRole, gap: number) => {
    const lines = balanceText(value, MAX_TEXT_WIDTH, (line) => measure(line, size, font));
    return { lines, size, font, gap, lineHeight: size * leading, height: lines.length * size * leading };
  };
  const eyebrow = text(spec.eyebrow, 48, 1.3, "body", 0);
  const title = text(spec.title, 136, 1.15, "title", 40);
  const say = text(spec.say, 54, 1.45, "body", 32);
  const faceGap = 48;

  const available = CONTENT_BOTTOM - CONTENT_TOP;
  const textHeight = [eyebrow, title, say].reduce((sum, block) => sum + block.gap + block.height, faceGap);
  const faceSize = Math.min(MAX_FACE, available - textHeight);
  let y = CONTENT_TOP + (available - textHeight - faceSize) / 2;

  const ops: CardLayout["ops"] = [];
  const place = (block: typeof eyebrow) => {
    y += block.gap;
    for (const line of block.lines) {
      ops.push({ kind: "text", text: line, x: center, y: y + block.lineHeight / 2, size: block.size, font: block.font });
      y += block.lineHeight;
    }
  };

  place(eyebrow);
  y += faceGap;
  ops.push({ kind: "face", face: spec.face, x: center - faceSize / 2, y, size: faceSize });
  y += faceSize;
  place(title);
  place(say);
  ops.push({ kind: "text", text: SITE_HOST, x: center, y: 1800, size: 44, font: "body" });

  return { background: COLORS[spec.color], ink: BASE.ink, ops };
}
