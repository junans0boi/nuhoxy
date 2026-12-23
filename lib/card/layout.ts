/** 저장 이미지(1080×1920)의 배치. 캔버스 없이 계산해 테스트할 수 있다. 결과 화면의 색 칸과 같은 그림이다. */
import type { Reason } from "../content/score.ts";
import { COLORS, type ColorKey, type Face, type Spicy } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import { SITE_HOST } from "../site.ts";

export interface CardSpec {
  /** 콘텐츠 제목 */
  eyebrow: string;
  /** 한 줄 아래의 작은 글. 결과 이름과 한 줄이 먼저 읽히게 그 뒤에 둔다. 예: "5단계 중 4단계" */
  label?: string;
  /** 결과 이름. 가장 크게 보인다. */
  title: string;
  /** 결과의 한 줄 */
  say: string;
  /** 자랑할 점. 흰 쪽지에 들어간다. */
  brag: string;
  /** 이 결과를 가른 내 답. 이 기기에서 한 사람에게만 있다. 자리가 모자라면 질문부터 빠진다. */
  answer?: Reason;
  /** 매운맛을 고른 사람만. 있으면 흰 쪽지(자랑할 점과 내 답) 자리에 "너 혹시…"와 말풍선 딱지 셋, 변호 한 줄이 들어간다. */
  spicy?: Spicy;
  color: ColorKey;
  face: Face;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
/** 스토리 화면은 위 250px과 아래 340px쯤을 앱의 버튼이 덮는다. 주소까지 모두 이 사이에 둔다. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 1580;
/** 사이트 주소 한 줄의 자리 */
const HOST = { y: 1542, size: 44 };
/** 나머지 글과 얼굴, 쪽지는 주소 위에서 끝난다. */
const CONTENT_BOTTOM = 1480;
export const MAX_TEXT_WIDTH = 920;
/**
 * 글이 길어도 얼굴은 이보다 작아지지 않는다. 대신 FITS의 순서로 줄인다.
 * 쪽지의 질문을 빼고, 답은 남긴 채 모든 글을 0.9배로 줄이고, 그래도 모자라면 답을 빼고 1배부터 0.9배, 0.8배로 줄인다.
 */
export const MIN_FACE = 280;
const MAX_FACE = 480;
/**
 * 흰 쪽지. 결과 화면의 쪽지처럼 흰 칼선을 두른 스티커다. 테두리는 안쪽에 그리고, 칼선은 사방으로 cut만큼 나온다.
 * shadow는 쪽지 아래로 비워 두는 자리다. 흐린 바닥 그림자는 그보다 조금 더 내려가 주소 위 빈자리에서 사라진다.
 */
const NOTE = { width: MAX_TEXT_WIDTH, padX: 44, padY: 32, radius: 36, border: 6, cut: 10, shadow: 12 };

/**
 * 매운맛 말풍선. 32자(SPICY_LIMIT.line) 한 줄이 글자 38px에서 두 줄 안에 든다. 칸마다 글에 맞춰 좁아지고,
 * 번갈아 왼쪽, 오른쪽으로 offset만큼 비켜 rotate만큼 기운다. 꼬리는 비킨 쪽에서 나온다.
 */
export const BUBBLE = { maxWidth: 880, padX: 32, padY: 16, radius: 32, border: 6, cut: 8, tail: 18, offset: 28, gap: 12 } as const;
const BUBBLE_TILT = [-1.2, 1, -0.8] as const;
/** 매운맛 카드의 얼굴은 쪽지 카드보다 작아도 된다. 글이 넷(줄 셋과 변호)이라 얼굴까지 크면 들어가지 않는다. */
export const MIN_SPICY_FACE = 220;

export type FontRole = "title" | "body";

/** x는 가운데, y는 줄의 세로 중앙 */
export interface TextOp {
  kind: "text";
  text: string;
  x: number;
  y: number;
  size: number;
  font: FontRole;
  /** 쪽지 안의 작은 글자는 옅게 쓴다. */
  muted?: boolean;
}

/** x, y는 왼쪽 위 */
export interface FaceOp {
  kind: "face";
  face: Face;
  x: number;
  y: number;
  size: number;
}

/** 흰 쪽지의 종이. x, y는 왼쪽 위이고 칼선과 그림자는 이 크기 밖에 그린다. */
export interface NoteOp {
  kind: "note";
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  border: number;
  /** 사방으로 두르는 흰 칼선의 너비 */
  cut: number;
  /** 아래로 비워 두는 바닥 그림자의 자리(칼선 포함) */
  shadow: number;
}

/** 쪽지 안의 점선. x는 왼쪽 끝, y는 선의 세로 중앙 */
export interface RuleOp {
  kind: "rule";
  x: number;
  y: number;
  width: number;
}

/**
 * 매운맛 한 줄을 담은 말풍선 딱지. 흰 종이에 잉크 테두리, 흰 칼선과 바닥 그림자를 두르고 조금 기울어 붙는다.
 * cx, cy는 가운데이고, 글줄의 y는 가운데에서 잰 거리다. 꼬리는 tail 쪽 옆구리 아래에서 옆으로 나온다(위아래 자리를 먹지 않는다).
 */
export interface BubbleOp {
  kind: "bubble";
  cx: number;
  cy: number;
  width: number;
  height: number;
  /** 기울기(도). 시계 방향이 + */
  rotate: number;
  radius: number;
  border: number;
  cut: number;
  tail: "left" | "right";
  /** 글은 왼쪽 정렬이다. padX는 왼쪽 테두리에서 글까지 */
  padX: number;
  lines: { text: string; y: number }[];
  size: number;
}

export type CardOp = TextOp | FaceOp | NoteOp | RuleOp | BubbleOp;

export interface CardLayout {
  background: string;
  ink: string;
  paper: string;
  muted: string;
  ops: CardOp[];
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

export const BRAG_HEADING = "자랑할 점";
/** 매운맛 줄 셋 위의 머리말. 줄은 1인칭이라 사이트가 "너 혹시…" 하고 묻고 내가 들키는 모양이 된다. */
export const SPICY_LEAD = "너 혹시…";
/** 질문을 뺐을 때 답 위에 적는다. */
export const ANSWER_HEADING = "내가 고른 답";

/** 쪽지에 무엇을 얼마나 크게 넣을지. 앞에서부터 해 보고 얼굴이 MIN_FACE 이상 남는 첫 번째를 쓴다. */
const FITS: readonly { answer: "full" | "choice" | "none"; scale: number }[] = [
  { answer: "full", scale: 1 },
  { answer: "choice", scale: 1 },
  { answer: "choice", scale: 0.9 },
  { answer: "none", scale: 1 },
  { answer: "none", scale: 0.9 },
  { answer: "none", scale: 0.8 },
];

interface Block {
  lines: string[];
  size: number;
  font: FontRole;
  muted: boolean;
  /** 위 요소와의 간격 */
  gap: number;
  lineHeight: number;
  height: number;
}

const heightOf = (blocks: readonly Block[]) => blocks.reduce((sum, block) => sum + block.gap + block.height, 0);

export function layoutCard(spec: CardSpec, measure: Measure): CardLayout {
  const center = CARD_WIDTH / 2;
  const available = CONTENT_BOTTOM - SAFE_TOP;
  const { spicy } = spec;
  // 매운맛 카드에는 쪽지가 없어 내가 고른 답도 들어가지 않는다.
  const answer = spec.answer?.choice && !spicy ? spec.answer : undefined;

  const attempt = ({ answer: keep, scale }: (typeof FITS)[number]) => {
    const text = (value: string, size: number, leading: number, font: FontRole, gap: number, width = MAX_TEXT_WIDTH, muted = false): Block => {
      const scaled = Math.round(size * scale);
      const lines = balanceText(value, width, (line) => measure(line, scaled, font));
      return { lines, size: scaled, font, muted, gap, lineHeight: scaled * leading, height: lines.length * scaled * leading };
    };
    const inNote = (value: string, size: number, leading: number, gap: number, muted = false) =>
      text(value, size, leading, "body", gap, NOTE.width - NOTE.padX * 2, muted);

    const eyebrow = text(spec.eyebrow, 44, 1.3, "body", 0);
    const title = text(spec.title, 116, 1.12, "title", 20);
    const say = text(spec.say, 50, 1.36, "body", 20);
    // 단계나 맞힌 개수는 결과 화면처럼 한 줄 아래에 작게 놓는다. 낮게 나와도 결과 이름이 먼저 읽힌다.
    const label = spec.label ? [text(spec.label, 36, 1.3, "body", 14)] : [];
    const faceGap = 28;
    const below = spicy ? spicyPart(spicy, text, scale, measure) : notePart(spec.brag, answer, keep, inNote);
    const rest = heightOf([eyebrow, title, say, ...label]) + faceGap + below.height;
    const faceSize = Math.max(0, Math.min(MAX_FACE, available - rest));

    const draw = (): CardOp[] => {
      const ops: CardOp[] = [];
      const cursor = { y: SAFE_TOP + (available - rest - faceSize) / 2 };
      const place = placer(ops, cursor, center);
      place(eyebrow);
      cursor.y += faceGap;
      ops.push({ kind: "face", face: spec.face, x: center - faceSize / 2, y: cursor.y, size: faceSize });
      cursor.y += faceSize;
      place(title);
      place(say);
      label.forEach(place);
      below.draw(ops, cursor, place);
      ops.push({ kind: "text", text: SITE_HOST, x: center, ...HOST, font: "body" });
      return ops;
    };
    return { faceSize, draw };
  };

  // 답이 없으면 답을 줄이는 단계는 건너뛴다. 끝까지 안 맞으면 마지막 것을 쓰고 얼굴이 MIN_FACE보다 작아진다.
  // 매운맛은 답이 없는 단계만 쓰고, 얼굴은 MIN_SPICY_FACE까지 작아져도 된다.
  const fits = FITS.filter((fit) => (answer ? true : fit.answer === "none")).map(attempt);
  const least = spicy ? MIN_SPICY_FACE : MIN_FACE;
  const { draw } = fits.find((fit) => fit.faceSize >= least) ?? fits[fits.length - 1];
  return { background: COLORS[spec.color], ink: BASE.ink, paper: BASE.paper, muted: BASE.muted, ops: draw() };
}

type Place = (block: Block) => void;
interface Cursor {
  y: number;
}
/** 얼굴과 한 줄 아래의 칸. 쪽지이거나 매운맛이다. */
interface Part {
  /** 위 간격과 그림자 자리까지 */
  height: number;
  draw: (ops: CardOp[], cursor: Cursor, place: Place) => void;
}

/** 글 덩이를 가운데에 줄마다 놓고 cursor를 내린다. */
const placer =
  (ops: CardOp[], cursor: Cursor, center: number): Place =>
  (block) => {
    cursor.y += block.gap;
    for (const line of block.lines) {
      const { size, font } = block;
      ops.push({ kind: "text", text: line, x: center, y: cursor.y + block.lineHeight / 2, size, font, ...(block.muted && { muted: true }) });
      cursor.y += block.lineHeight;
    }
  };

/** 흰 쪽지: 자랑할 점, 그 아래 점선과 내가 고른 답 */
function notePart(
  bragText: string,
  answer: Reason | undefined,
  keep: (typeof FITS)[number]["answer"],
  inNote: (value: string, size: number, leading: number, gap: number, muted?: boolean) => Block,
): Part {
  const brag = [inNote(BRAG_HEADING, 30, 1.3, 0, true), inNote(bragText, 44, 1.36, 4)];
  const picked =
    answer && keep !== "none"
      ? [keep === "full" ? inNote(answer.question, 34, 1.34, 0, true) : inNote(ANSWER_HEADING, 30, 1.3, 0, true), inNote(answer.choice, 44, 1.36, 4)]
      : [];
  const noteGap = 36;
  const ruleGap = 24;
  const noteHeight = NOTE.padY * 2 + heightOf(brag) + (picked.length > 0 ? ruleGap * 2 + heightOf(picked) : 0);
  return {
    height: noteGap + noteHeight + NOTE.shadow,
    draw(ops, cursor, place) {
      const center = CARD_WIDTH / 2;
      cursor.y += noteGap;
      const { width, radius, border, cut, shadow, padX, padY } = NOTE;
      ops.push({ kind: "note", x: center - width / 2, y: cursor.y, width, height: noteHeight, radius, border, cut, shadow });
      cursor.y += padY;
      brag.forEach(place);
      if (picked.length > 0) {
        cursor.y += ruleGap;
        ops.push({ kind: "rule", x: center - width / 2 + padX, y: cursor.y, width: width - padX * 2 });
        cursor.y += ruleGap;
        picked.forEach(place);
      }
    },
  };
}

/** 말풍선이 기울었을 때 차지하는 세로 길이(칼선 포함) */
export const tiltedHeight = (width: number, height: number, degrees: number, cut: number): number => {
  const angle = (Math.abs(degrees) * Math.PI) / 180;
  return height * Math.cos(angle) + width * Math.sin(angle) + cut * 2;
};

/** 매운맛: "너 혹시…", 말풍선 딱지 셋, 변호 한 줄 */
function spicyPart(
  spicy: Spicy,
  text: (value: string, size: number, leading: number, font: FontRole, gap: number) => Block,
  scale: number,
  measure: Measure,
): Part {
  const lead = text(SPICY_LEAD, 40, 1.25, "body", 24);
  const defense = text(spicy.defense, 32, 1.3, "body", 20);
  const size = Math.round(38 * scale);
  const lineHeight = size * 1.28;
  const { maxWidth, padX, padY, radius, border, cut, offset, gap } = BUBBLE;
  const bubbles = spicy.lines.map((line, i) => {
    const lines = balanceText(line, maxWidth - padX * 2, (part) => measure(part, size, "body"));
    const width = Math.max(...lines.map((part) => measure(part, size, "body"))) + padX * 2;
    const height = lines.length * lineHeight + padY * 2;
    const rotate = BUBBLE_TILT[i % BUBBLE_TILT.length];
    return { lines, width, height, rotate, gap: i === 0 ? 10 : gap, box: tiltedHeight(width, height, rotate, cut) };
  });
  return {
    height: heightOf([lead, defense]) + bubbles.reduce((sum, bubble) => sum + bubble.gap + bubble.box, 0),
    draw(ops, cursor, place) {
      place(lead);
      bubbles.forEach((bubble, i) => {
        cursor.y += bubble.gap;
        // 번갈아 왼쪽, 오른쪽으로 비켜 붙는다. 꼬리는 비킨 쪽에서 나온다.
        const side = i % 2 === 0 ? -1 : 1;
        const { width, height, rotate } = bubble;
        ops.push({
          kind: "bubble",
          cx: CARD_WIDTH / 2 + side * offset,
          cy: cursor.y + bubble.box / 2,
          width,
          height,
          rotate,
          radius,
          border,
          cut,
          tail: side < 0 ? "left" : "right",
          padX,
          lines: bubble.lines.map((part, j) => ({ text: part, y: -height / 2 + padY + lineHeight * (j + 0.5) })),
          size,
        });
        cursor.y += bubble.box;
      });
      place(defense);
    },
  };
}
