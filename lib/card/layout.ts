/** 저장 이미지(1080×1920)의 배치. 캔버스 없이 계산해 테스트할 수 있다. 결과 화면 위쪽과 같은 그림이다. */
import { COLORS, type ColorKey, type Face } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import { SITE_HOST } from "../site.ts";

export interface CardSpec {
  /** 콘텐츠 제목 */
  eyebrow: string;
  /** 결과 이름 위의 짧은 글. 예: "5단계 중 4단계" */
  label?: string;
  /** 결과 이름. 가장 크게 보인다. */
  title: string;
  /** 결과의 한 줄 */
  say: string;
  color: ColorKey;
  face: Face;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
/** 스토리 화면은 위 250px과 아래 340px쯤을 앱의 버튼이 덮는다. 주소까지 모두 이 사이에 둔다. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 1580;
/** 사이트 주소 한 줄의 자리 */
const HOST = { y: 1540, size: 48 };
/** 나머지 글과 얼굴은 주소 위에서 끝난다. */
const CONTENT_BOTTOM = 1460;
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

/** mark 다음에서 두 줄로 나눈다. 가장 고르게 나뉜 것도 짧은 줄이 긴 줄의 least배가 안 되면 undefined */
function splitAfter(mark: RegExp, least: number, text: string, maxWidth: number, measure: (text: string) => number): string[] | undefined {
  const evenness = (pair: string[]) => {
    const [short, long] = pair.map(measure).sort((a, b) => a - b);
    return long <= maxWidth ? short / long : 0;
  };
  return [...text.matchAll(mark)]
    .map(({ index }) => [text.slice(0, index), text.slice(index + 1)])
    .filter((pair) => evenness(pair) >= least)
    .sort((a, b) => evenness(b) - evenness(a))[0];
}

/**
 * 줄 수는 그대로 두고 줄 길이를 고르게 한다. 마지막 줄에 한 낱말만 남지 않는다.
 * 두 줄이면 문장이 끝나는 곳, 그다음 쉼표에서 먼저 나눠 본다.
 */
export function balanceText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  let best = wrapText(text, maxWidth, measure);
  const count = best.length;
  if (count === 2) {
    const pair = splitAfter(/(?<=[.?!]) /g, 0.3, text, maxWidth, measure) ?? splitAfter(/(?<=,) /g, 0.5, text, maxWidth, measure);
    if (pair) return pair;
  }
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
  // 단계나 등급은 결과 화면처럼 얼굴과 결과 이름 사이에 놓는다.
  const label = spec.label ? [text(spec.label, 44, 1.3, "body", 32)] : [];
  const title = text(spec.title, 136, 1.15, "title", label.length > 0 ? 12 : 40);
  const say = text(spec.say, 62, 1.4, "body", 32);
  const faceGap = 48;

  const available = CONTENT_BOTTOM - SAFE_TOP;
  const textHeight = [eyebrow, ...label, title, say].reduce((sum, block) => sum + block.gap + block.height, faceGap);
  const faceSize = Math.min(MAX_FACE, available - textHeight);
  let y = SAFE_TOP + (available - textHeight - faceSize) / 2;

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
  label.forEach(place);
  place(title);
  place(say);
  ops.push({ kind: "text", text: SITE_HOST, x: center, ...HOST, font: "body" });

  return { background: COLORS[spec.color], ink: BASE.ink, ops };
}
