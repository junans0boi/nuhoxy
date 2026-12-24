/**
 * 저장 이미지 두 가지(보통 한 장, 대결 한 장)가 함께 쓰는 틀. 편의 옅은 색 바탕 위에 조금 기운 흰 판정서가 놓이고,
 * 판정서의 머리는 편의 색으로 칠해 혐의와 증거물 그림을 나란히 둔다.
 * 위에는 글자 로고와 사건 번호, 아래에는 "너도 걸리나 해 봐"와 사이트 주소가 있다. 캔버스 없이 계산해 테스트할 수 있다.
 */
import { TOPICS, type TopicKey } from "../content/topics.ts";
import { BASE } from "../design/colors.ts";
import { EVIDENCE_IMAGE } from "../design/evidence-image.ts";
import { SITE_HOST, SITE_NAME } from "../site.ts";
import { balanceText } from "./text.ts";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
/** 스토리 화면은 위 250px과 아래 340px쯤을 앱의 버튼이 덮는다. 로고부터 주소까지 모두 이 사이에 둔다. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 1580;
export const CTA = "너도 걸리나 해 봐";

/** title 900, strong 800, body 700. 굵기와 자간은 render.ts가 정한다. */
export type FontRole = "title" | "strong" | "body";
export type Measure = (text: string, size: number, role: FontRole) => number;

/** 한 줄. x는 align 쪽 끝, y는 줄의 세로 중앙 */
export interface TextOp {
  kind: "text";
  text: string;
  x: number;
  y: number;
  size: number;
  role: FontRole;
  color: string;
  align: "left" | "center" | "right";
  /** 글자 아래에 긋는 형광펜의 너비. 글과 같은 쪽 끝에서 시작한다. */
  highlight?: number;
}

/** 모서리가 둥근 네모. x, y는 왼쪽 위. border는 안쪽에 그린다. */
export interface BoxOp {
  kind: "box";
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
  border?: { width: number; color: string };
}

/** 증거물 그림(lib/design/evidence-image.ts) */
export interface ArtOp {
  kind: "art";
  of: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 가로 점선. y는 선의 세로 중앙 */
export interface DashOp {
  kind: "dash";
  x: number;
  y: number;
  width: number;
}

/** 기울어진 이중선 도장. cx, cy는 가운데 */
export interface StampOp {
  kind: "stamp";
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotate: number;
  text: string;
  size: number;
}

export type SheetOp = TextOp | BoxOp | ArtOp | DashOp | StampOp;

export interface SheetLayout {
  /** 바탕 색 */
  background: string;
  /** 판정서 한 장. x, y는 왼쪽 위이고, 가운데를 축으로 rotate만큼 기운다. 색인은 왼쪽 위에 튀어나온다. 색인과 head 높이까지는 편의 색이다. */
  sheet: { x: number; y: number; width: number; height: number; rotate: number; tab: { width: number; height: number }; head: { height: number; color: string } };
  /** 판정서와 함께 기운다. 좌표는 기울기 전 */
  ops: SheetOp[];
  /** 책상 위에 바로 적는 글. 로고, 사건 번호, 권하는 말, 주소 */
  desk: TextOp[];
}

export const SHEET = { width: 944, padX: 58, padY: 46, rotate: -1.2, radius: 34, tabHeight: 62, tabPadX: 34 } as const;
export const SHEET_X = (CARD_WIDTH - SHEET.width) / 2;
/** 판정서 안의 글이 시작하는 자리와 너비 */
export const INNER_X = SHEET_X + SHEET.padX;
export const INNER_WIDTH = SHEET.width - SHEET.padX * 2;
/** 판정서와 색인이 기운 채로 드는 세로 자리. 로고 줄과 주소 줄 사이다. */
const AREA = { top: 332, bottom: 1486 };
const TILT = Math.sin((Math.abs(SHEET.rotate) * Math.PI) / 180) * (SHEET.width / 2);
/** 판정서 안에 글을 넣을 수 있는 가장 큰 높이 */
export const MAX_INNER_HEIGHT = AREA.bottom - AREA.top - SHEET.tabHeight - TILT * 2 - SHEET.padY * 2;

const DESK = { left: 80, right: CARD_WIDTH - 80, top: 284, bottom: 1540, logo: 62, number: 34, cta: 54, host: 36 };

/** 판정서 안에 위에서 아래로 쌓는 칸 하나 */
export interface Part {
  /** 위 칸과의 간격. 맨 위 칸의 간격은 쓰지 않는다. */
  gap: number;
  height: number;
  draw: (y: number) => SheetOp[];
}

export const stackHeight = (parts: readonly Part[]): number => parts.reduce((sum, part, i) => sum + (i === 0 ? 0 : part.gap) + part.height, 0);

export function drawStack(parts: readonly Part[], top: number): SheetOp[] {
  let y = top;
  return parts.flatMap((part, i) => {
    y += i === 0 ? 0 : part.gap;
    const ops = part.draw(y);
    y += part.height;
    return ops;
  });
}

export interface TextStyle {
  size: number;
  leading: number;
  role: FontRole;
  gap?: number;
  color?: string;
  x?: number;
  width?: number;
  align?: TextOp["align"];
  highlight?: boolean;
}

/** 정해진 줄로 놓는 글. align이 center면 x는 가운데다. */
export function linesPart(lines: readonly string[], style: TextStyle, measure: Measure): Part {
  const { size, leading, role, gap = 0, color = BASE.ink, x = INNER_X, align = "left", highlight } = style;
  const lineHeight = size * leading;
  return {
    gap,
    height: lines.length * lineHeight,
    draw: (y) =>
      lines.map((text, i) => ({
        kind: "text",
        text,
        x,
        y: y + lineHeight * (i + 0.5),
        size,
        role,
        color,
        align,
        ...(highlight && { highlight: measure(text, size, role) }),
      })),
  };
}

/** 너비에 맞춰 줄을 나눠 놓는 글 */
export const textPart = (text: string, style: TextStyle, measure: Measure): Part =>
  linesPart(balanceText(text, style.width ?? INNER_WIDTH, (line) => measure(line, style.size, style.role)), style, measure);

/** 머리 안의 글과 그림 아래 여백, 머리와 그다음 글 사이 */
const HEAD_PAD = 30;
const HEAD_GAP = 26;
/** 머리와 그다음 칸 사이에 드는 높이. 배치할 자리를 셀 때 더한다. */
export const HEAD_SPACE = HEAD_PAD + HEAD_GAP;
/** 그림의 너비. 높이는 비율대로 */
const ART_WIDTH = 270;

export interface SheetSpec {
  /** 콘텐츠 제목. 색인에 적는다. */
  eyebrow: string;
  /** 주제. 바탕과 머리의 색이 된다. 없으면 회색이다. */
  topic?: TopicKey;
  /** "No.006" */
  caseNo?: string;
  /** 혐의 한 줄. 판정서의 머리에 적는다. */
  charge?: string;
  /** 머리에 놓는 증거물 그림의 이름(편의 slug) */
  art?: string;
}

/** 판정서의 머리. 왼쪽에 혐의, 오른쪽에 증거물 그림. 둘 다 없으면 undefined */
export function headPart({ charge, art }: Pick<SheetSpec, "charge" | "art">, measure: Measure, scale = 1): Part | undefined {
  if (!charge && !art) return undefined;
  const width = art ? Math.round(ART_WIDTH * scale) : 0;
  const picture = { width, height: (width * EVIDENCE_IMAGE.height) / EVIDENCE_IMAGE.width };
  const room = INNER_WIDTH - (art ? picture.width + 24 : 0);
  const text = charge ? textPart(charge, { size: Math.round(54 * scale), leading: 1.26, role: "title", width: room }, measure) : undefined;
  const height = Math.max(picture.height, text?.height ?? 0);
  return {
    gap: 0,
    height,
    draw: (y) => [
      ...(text?.draw(y + (height - text.height) / 2) ?? []),
      ...(art ? [{ kind: "art" as const, of: art, x: INNER_X + INNER_WIDTH - picture.width, y: y + (height - picture.height) / 2, ...picture }] : []),
    ],
  };
}

/** 쌓은 칸을 판정서 한 장에 담아 로고와 주소 사이 가운데에 놓는다. head가 있으면 parts의 맨 앞에 HEAD_SPACE만큼 띄워 놓는다. */
export function layoutSheet({ eyebrow, topic, caseNo }: SheetSpec, body: readonly Part[], measure: Measure, head?: Part): SheetLayout {
  const colors = topic && TOPICS[topic];
  const parts = head ? [head, ...body.map((part, i) => (i === 0 ? { ...part, gap: part.gap + HEAD_SPACE } : part))] : body;
  const height = stackHeight(parts) + SHEET.padY * 2;
  const taken = SHEET.tabHeight + height + TILT * 2;
  const y = AREA.top + TILT + Math.max(0, (AREA.bottom - AREA.top - taken) / 2) + SHEET.tabHeight;
  const tabText = textPart(eyebrow, { size: 34, leading: 1, role: "strong", color: BASE.ink, x: SHEET_X + SHEET.tabPadX, width: SHEET.width }, measure);
  const tab = { width: measure(eyebrow, 34, "strong") + SHEET.tabPadX * 2, height: SHEET.tabHeight };

  const desk = (text: string, at: Pick<TextOp, "x" | "y" | "size" | "align" | "role">, color: string = BASE.ink): TextOp => ({ kind: "text", text, color, ...at });
  // 글자 로고(components/Wordmark.tsx): 첫 글자, 형광펜을 그은 나머지, 작은 물음표
  const [first, rest] = [SITE_NAME.slice(0, 1), SITE_NAME.slice(1)];
  const logo = { y: DESK.top, size: DESK.logo, align: "left", role: "title" } as const;
  const restX = DESK.left + measure(first, DESK.logo, "title");
  const restWidth = measure(rest, DESK.logo, "title");
  // 주소가 길면 권하는 말과 겹치지 않게 줄인다.
  const hostRoom = DESK.right - DESK.left - measure(CTA, DESK.cta, "title") - 40;
  const hostSize = Math.min(DESK.host, Math.floor((hostRoom / measure(SITE_HOST, 100, "strong")) * 100));
  return {
    background: colors?.tint ?? BASE.soft,
    sheet: { x: SHEET_X, y, width: SHEET.width, height, rotate: SHEET.rotate, tab, head: { height: head ? SHEET.padY + head.height + HEAD_PAD : 0, color: head ? (colors?.fill ?? BASE.line) : BASE.paper } },
    ops: [...tabText.draw(y - SHEET.tabHeight + 20), ...drawStack(parts, y + SHEET.padY)],
    desk: [
      desk(first, { ...logo, x: DESK.left }),
      { ...desk(rest, { ...logo, x: restX }), highlight: restWidth },
      desk("?", { ...logo, x: restX + restWidth + DESK.logo * 0.08, y: DESK.top + DESK.logo * 0.07, size: DESK.logo * 0.8 }),
      ...(caseNo ? [desk(`판정서 ${caseNo}`, { x: DESK.right, y: DESK.top + 6, size: DESK.number, align: "right", role: "strong" }, BASE.muted)] : []),
      desk(CTA, { x: DESK.left, y: DESK.bottom, size: DESK.cta, align: "left", role: "title" }),
      desk(SITE_HOST, { x: DESK.right, y: DESK.bottom + 4, size: hostSize, align: "right", role: "strong" }),
    ],
  };
}

/** 틀에 늘 들어가는 글. 글꼴을 미리 받을 때 쓴다. */
export const SHEET_TEXT = `${SITE_NAME}?판정서 No.0123456789${CTA}${SITE_HOST}`;
