/**
 * 1080×1920 저장 카드의 배치. 캔버스 없이 계산해 테스트할 수 있다.
 *
 * 시안(e-calm.html)의 `.scard`와 같은 비율이다. 화면 카드(HTML)도 같은 퍼센트·cqw 값을 쓰므로
 * 숫자를 바꾸면 화면 카드도 함께 바꾼다. 1cqw = 카드 너비의 1% = 10.8px.
 */
import { isHexColor, mixWithWhite, RESULT_CARD_MIX } from "../color.ts";
import { SITE_HOST, SITE_NAME } from "../site.ts";

export interface CardSpec {
  /** 가장 크게 보이는 문구 */
  title: string;
  /** 제목 위 작은 문구. 테스트 제목. 예: "너 혹시 도파민 중독이야?" */
  eyebrow?: string;
  emoji?: string;
  /** 점수 문구. 예: "도파민 지수 82점" */
  score?: string;
  description?: string;
  /** 한 줄 일침. 따옴표 없이 넘기면 카드가 “”로 감싼다. */
  punchline?: string;
  /** 대표색 #RRGGBB. 바탕에 22%로 섞는다. 비우거나 형식이 틀리면 회색 바탕 */
  color?: string;
  /** 장식 목록(트리 카드). 이모지를 아래가 넓은 삼각형으로 그린다. 최대 60개 */
  ornaments?: string[];
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
const CQW = CARD_WIDTH / 100;

/** 본문은 이 사이에만 그린다(시안 15%~78%). 아래는 인스타 링크 스티커 자리 */
export const CONTENT_TOP = CARD_HEIGHT * 0.15;
export const CONTENT_BOTTOM = CARD_HEIGHT * 0.78;
/** 본문 좌우 여백 9% */
export const MAX_TEXT_WIDTH = CARD_WIDTH * 0.82;

/**
 * 글자색은 토큰과 같은 단색이다(app/globals.css의 text-primary, text-muted).
 * 시안의 "검은색 70%·60%"는 바탕마다 대비가 달라져서, 모든 결과 색 22% 바탕에서 4.5:1을 넘는 단색을 쓴다.
 */
export const CARD_COLORS = {
  text: "#18181B",
  muted: "#5E5E66",
  /** 색이 없을 때의 바탕(surface) */
  fallback: "#F5F5F3",
  tile: "#FFFFFF",
  /** 링크 스티커 자리 점선(장식) */
  dash: "rgba(24, 24, 27, 0.3)",
};

/** 카드 바탕색. 결과 색 22% + 흰색 */
export const cardBackground = (color: string | undefined): string =>
  isHexColor(color) ? mixWithWhite(color, RESULT_CARD_MIX) : CARD_COLORS.fallback;

/** x는 가운데, y는 줄의 세로 중앙 */
export interface TextOp {
  kind: "text";
  text: string;
  x: number;
  y: number;
  size: number;
  weight: number;
  color: string;
  /** 글자 사이. em 단위(예: -0.03) */
  tracking?: number;
}

/** 둥근 사각형. x, y는 왼쪽 위 */
export interface BoxOp {
  kind: "box";
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  fill?: string;
  stroke?: string;
  lineWidth?: number;
  dash?: number[];
}

export type CardOp = TextOp | BoxOp;

export type Measure = (text: string, size: number, weight: number) => number;

const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const graphemes = (text: string) => Array.from(segmenter.segment(text), (part) => part.segment);

/** 띄어쓰기에서 줄을 바꾸고(keep-all), 한 낱말이 너비를 넘을 때만 글자 단위로 자른다. */
export function wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word;
      if (measure(joined) <= maxWidth) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      if (measure(word) <= maxWidth) {
        line = word;
        continue;
      }
      for (const char of graphemes(word)) {
        if (line && measure(line + char) > maxWidth) {
          lines.push(line);
          line = char;
        } else {
          line += char;
        }
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** 아래 줄부터 넓게 채운 삼각형의 줄별 개수(위에서 아래로) */
export function treeRows(count: number): number[] {
  let width = 0;
  while ((width * (width + 1)) / 2 < count) width++;
  const rows: number[] = [];
  for (let left = count; left > 0; width--) {
    const size = Math.min(width, left);
    rows.unshift(size);
    left -= size;
  }
  return rows;
}

/** 따옴표가 없으면 “”로 감싼다(화면의 한마디와 같게). */
const quote = (value: string) => (/^[“"‘']/.test(value.trim()) ? value.trim() : `“${value.trim()}”`);

interface Block {
  height: number;
  /** 앞 블록과의 간격에 더하는 여백(시안의 margin) */
  marginTop: number;
  marginBottom: number;
  place: (top: number) => CardOp[];
}

/** 시안 `.sc-body`의 gap 2.4cqw */
const GAP = 2.4 * CQW;
/** 시안 카드 너비 340px에서 1.5px 점선 */
const STICKER_LINE = (1.5 * CARD_WIDTH) / 340;
const SCALES = [1, 0.92, 0.84, 0.76, 0.68, 0.6];

function build(spec: CardSpec, measure: Measure, scale: number): { blocks: Block[]; truncated: boolean } {
  const blocks: Block[] = [];
  let truncated = false;
  const center = CARD_WIDTH / 2;

  /** size는 cqw, leading은 줄 높이 배수 */
  const text = (
    value: string | undefined,
    size: number,
    weight: number,
    leading: number,
    color: string,
    maxLines: number,
    { tracking, marginTop = 0 }: { tracking?: number; marginTop?: number } = {},
  ) => {
    if (!value?.trim()) return;
    const fontSize = Math.round(size * CQW * scale * 10) / 10;
    const width = (line: string) => measure(line, fontSize, weight);
    let lines = wrapText(value, MAX_TEXT_WIDTH, width);
    if (lines.length > maxLines) {
      truncated = true;
      lines = lines.slice(0, maxLines);
      const last = graphemes(lines[maxLines - 1]);
      while (last.length > 0 && width(`${last.join("")}…`) > MAX_TEXT_WIDTH) last.pop();
      lines[maxLines - 1] = `${last.join("")}…`;
    }
    const lineHeight = fontSize * leading;
    blocks.push({
      height: lines.length * lineHeight,
      marginTop: marginTop * CQW * scale,
      marginBottom: 0,
      place: (top) =>
        lines.map((line, i) => ({
          kind: "text",
          text: line,
          x: center,
          y: top + lineHeight * (i + 0.5),
          size: fontSize,
          weight,
          color,
          ...(tracking ? { tracking } : {}),
        })),
    });
  };

  /** 흰 둥근 칸(너비 30cqw, 둥근 8cqw) 안의 이모지 16cqw. 위아래 여백 2cqw */
  const emojiTile = (emoji: string | undefined) => {
    if (!emoji?.trim()) return;
    const side = 30 * CQW * scale;
    blocks.push({
      height: side,
      marginTop: 2 * CQW * scale,
      marginBottom: 2 * CQW * scale,
      place: (top) => [
        { kind: "box", x: center - side / 2, y: top, width: side, height: side, radius: 8 * CQW * scale, fill: CARD_COLORS.tile },
        { kind: "text", text: emoji.trim(), x: center, y: top + side / 2, size: 16 * CQW * scale, weight: 400, color: CARD_COLORS.text },
      ],
    });
  };

  /** 트리 카드: 흰 둥근 판 위에 장식을 아래가 넓은 삼각형으로 */
  const ornaments = (items: string[]) => {
    const rows = treeRows(items.length);
    if (rows.length === 0) return;
    const padding = 6 * CQW * scale;
    const widest = Math.max(...rows);
    const cell = Math.min(13 * CQW, (MAX_TEXT_WIDTH - padding * 2) / widest, (60 * CQW) / rows.length) * scale;
    const width = Math.min(MAX_TEXT_WIDTH, Math.max(30 * CQW * scale, widest * cell + padding * 2));
    const height = rows.length * cell + padding * 2;
    blocks.push({
      height,
      marginTop: 2 * CQW * scale,
      marginBottom: 2 * CQW * scale,
      place: (top) => {
        let next = 0;
        return [
          { kind: "box", x: center - width / 2, y: top, width, height, radius: 8 * CQW * scale, fill: CARD_COLORS.tile },
          ...rows.flatMap((size, row) =>
            Array.from({ length: size }, (_, column): CardOp => ({
              kind: "text",
              text: items[next++],
              x: center + (column - (size - 1) / 2) * cell,
              y: top + padding + cell * (row + 0.5),
              size: Math.round(cell * 0.72),
              weight: 400,
              color: CARD_COLORS.text,
            })),
          ),
        ];
      },
    });
  };

  text(spec.eyebrow, 3.8, 600, 1.3, CARD_COLORS.muted, 2);
  emojiTile(spec.emoji);
  ornaments((spec.ornaments ?? []).slice(0, 60));
  text(spec.title, 8.6, 800, 1.25, CARD_COLORS.text, 3, { tracking: -0.03 });
  text(spec.score, 4.2, 600, 1.3, CARD_COLORS.muted, 2);
  text(spec.description, 4.2, 500, 1.6, CARD_COLORS.text, 7, { marginTop: 1.5 });
  text(spec.punchline?.trim() ? quote(spec.punchline) : undefined, 4.5, 700, 1.45, CARD_COLORS.text, 3);

  return { blocks, truncated };
}

/** 블록 사이 간격. 여백(margin)은 gap에 더해진다. */
const spacing = (blocks: Block[], scale: number, index: number) =>
  index === 0 ? 0 : GAP * scale + blocks[index - 1].marginBottom + blocks[index].marginTop;

const totalHeight = (blocks: Block[], scale: number) =>
  blocks.reduce(
    (sum, block, i) =>
      sum + block.height + spacing(blocks, scale, i) + (i === 0 ? block.marginTop : 0) + (i === blocks.length - 1 ? block.marginBottom : 0),
    0,
  );

/**
 * 카드 전체를 그리는 순서대로 돌려준다: 바탕, 로고, 본문, 링크 스티커 자리, 주소.
 * 본문은 15%~78% 사이 세로 가운데. 넘치면 글자를 줄이고, 그래도 넘치면 말줄임한다.
 */
export function layoutCard(spec: CardSpec, measure: Measure): CardOp[] {
  const available = CONTENT_BOTTOM - CONTENT_TOP;
  let scale = SCALES[0];
  let result = build(spec, measure, scale);
  for (const next of SCALES.slice(1)) {
    if (!result.truncated && totalHeight(result.blocks, scale) <= available) break;
    scale = next;
    result = build(spec, measure, scale);
  }

  const { blocks } = result;
  let top = CONTENT_TOP + Math.max(0, (available - totalHeight(blocks, scale)) / 2) + (blocks[0]?.marginTop ?? 0);
  const body = blocks.flatMap((block, i) => {
    if (i > 0) top += spacing(blocks, scale, i);
    const ops = block.place(top);
    top += block.height;
    return ops;
  });

  const center = CARD_WIDTH / 2;
  const logoSize = 5.6 * CQW;
  const stickerSize = 3.3 * CQW;
  const hostSize = 3.4 * CQW;
  const sticker = { x: CARD_WIDTH * 0.25, y: CARD_HEIGHT * 0.81, width: CARD_WIDTH * 0.5, height: CARD_HEIGHT * 0.075 };
  // 시안의 주소는 기본 줄 높이(약 1.2)로 아래에서 3.6% 떨어져 있다.
  const hostCenter = CARD_HEIGHT * (1 - 0.036) - (hostSize * 1.2) / 2;

  return [
    { kind: "box", x: 0, y: 0, width: CARD_WIDTH, height: CARD_HEIGHT, radius: 0, fill: cardBackground(spec.color) },
    { kind: "text", text: SITE_NAME, x: center, y: CARD_HEIGHT * 0.065 + logoSize / 2, size: logoSize, weight: 800, color: CARD_COLORS.text, tracking: -0.04 },
    ...body,
    { kind: "box", ...sticker, radius: 3 * CQW, stroke: CARD_COLORS.dash, lineWidth: STICKER_LINE, dash: [STICKER_LINE * 3, STICKER_LINE * 2] },
    { kind: "text", text: "링크 스티커 자리", x: center, y: sticker.y + sticker.height / 2, size: stickerSize, weight: 600, color: CARD_COLORS.muted },
    { kind: "text", text: SITE_HOST, x: center, y: hostCenter, size: hostSize, weight: 600, color: CARD_COLORS.muted },
  ];
}
