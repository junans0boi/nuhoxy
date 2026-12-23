/**
 * 대결 한 장(1080×1920)의 배치. 캔버스 없이 계산해 테스트할 수 있다.
 * 바탕을 세로로 반씩 나눠 왼쪽은 내 결과 색, 오른쪽은 친구 결과 색으로 칠하고, 각 반에 얼굴과 이름을 놓는다.
 * 매운 줄, 단계 숫자, 이긴 쪽 표시는 넣지 않는다. 받은 사람이 올려도 보낸 사람의 낮은 결과가 놀림감이 되지 않게 한다.
 */
import type { Versus } from "../play/versus.ts";
import { COLORS, type ColorKey, type Face } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import { SITE_HOST } from "../site.ts";
import { balanceText, CARD_HEIGHT, CARD_WIDTH, type FaceOp, MAX_TEXT_WIDTH, type Measure, SAFE_TOP, type TextOp } from "./layout.ts";

export interface VersusSide {
  /** "나" 또는 "친구" */
  who: string;
  title: string;
  color: ColorKey;
  face: Face;
}

export interface VersusSpec {
  /** ShareActions가 보통 저장 이미지와 가르는 표시 */
  versus: true;
  /** 콘텐츠 제목 */
  eyebrow: string;
  headline: string;
  line: string;
  /** 왼쪽 */
  me: VersusSide;
  /** 오른쪽 */
  friend: VersusSide;
}

export const isVersusSpec = (spec: object): spec is VersusSpec => "versus" in spec && spec.versus === true;

export const versusSpec = (eyebrow: string, { me, friend, headline, line }: Versus): VersusSpec => ({
  versus: true,
  eyebrow,
  headline,
  line,
  me: { who: "나", title: me.title, color: me.color, face: me.face },
  friend: { who: "친구", title: friend.title, color: friend.color, face: friend.face },
});

/** 반쪽 바탕. x, y는 왼쪽 위 */
export interface FillOp {
  kind: "fill";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

/** 가운데 솔기 위의 검은 동그라미와 그 안의 흰 글자. x, y는 가운데 */
export interface BadgeOp {
  kind: "badge";
  x: number;
  y: number;
  radius: number;
  text: string;
  size: number;
}

export type VersusOp = TextOp | FaceOp | FillOp | BadgeOp;

export interface VersusLayout {
  ink: string;
  paper: string;
  ops: VersusOp[];
}

const HALF = CARD_WIDTH / 2;
/** 한쪽 결과 이름이 들어가는 너비. 가운데 동그라미와 겹치지 않는다. */
export const COLUMN_WIDTH = 440;
const COLUMN_CENTERS = [HALF / 2, HALF + HALF / 2] as const;
export const MAX_VERSUS_FACE = 360;
export const MIN_VERSUS_FACE = 240;
const BADGE = { radius: 66, size: 52 };
const HOST = { y: 1542, size: 44 };
const CONTENT_BOTTOM = 1480;

interface Block {
  lines: string[];
  size: number;
  font: TextOp["font"];
  lineHeight: number;
  height: number;
}

/** 글자가 커서 얼굴이 작아지면 이 배율 순서로 줄인다. */
const SCALES = [1, 0.9, 0.8] as const;

export function layoutVersus(spec: VersusSpec, measure: Measure): VersusLayout {
  const available = CONTENT_BOTTOM - SAFE_TOP;

  const attempt = (scale: number) => {
    const block = (text: string, size: number, leading: number, font: TextOp["font"], width: number): Block => {
      const scaled = Math.round(size * scale);
      const lines = balanceText(text, width, (line) => measure(line, scaled, font));
      return { lines, size: scaled, font, lineHeight: scaled * leading, height: lines.length * scaled * leading };
    };
    const eyebrow = block(spec.eyebrow, 44, 1.3, "body", MAX_TEXT_WIDTH);
    const headline = block(spec.headline, 96, 1.14, "title", MAX_TEXT_WIDTH);
    const sides = [spec.me, spec.friend].map((side) => ({
      side,
      who: block(side.who, 44, 1.3, "body", COLUMN_WIDTH),
      title: block(side.title, 64, 1.16, "title", COLUMN_WIDTH),
    }));
    const line = block(spec.line, 46, 1.36, "body", MAX_TEXT_WIDTH);
    const gaps = { headline: 20, faces: 64, who: 30, title: 6, line: 60 };
    const columns = Math.max(...sides.map(({ who, title }) => gaps.who + who.height + gaps.title + title.height));
    const rest = eyebrow.height + gaps.headline + headline.height + gaps.faces + columns + gaps.line + line.height;
    const faceSize = Math.max(0, Math.min(MAX_VERSUS_FACE, available - rest));

    const draw = (): VersusOp[] => {
      const ops: VersusOp[] = [
        { kind: "fill", x: 0, y: 0, width: HALF, height: CARD_HEIGHT, color: COLORS[spec.me.color] },
        { kind: "fill", x: HALF, y: 0, width: HALF, height: CARD_HEIGHT, color: COLORS[spec.friend.color] },
      ];
      const place = (text: Block, x: number, top: number) =>
        text.lines.forEach((value, i) =>
          ops.push({ kind: "text", text: value, x, y: top + text.lineHeight * (i + 0.5), size: text.size, font: text.font }),
        );

      let y = SAFE_TOP + (available - rest - faceSize) / 2;
      place(eyebrow, HALF, y);
      y += eyebrow.height + gaps.headline;
      place(headline, HALF, y);
      y += headline.height + gaps.faces;
      sides.forEach(({ side }, i) => ops.push({ kind: "face", face: side.face, x: COLUMN_CENTERS[i] - faceSize / 2, y, size: faceSize }));
      ops.push({ kind: "badge", x: HALF, y: y + faceSize / 2, radius: BADGE.radius, text: "VS", size: BADGE.size });
      y += faceSize;
      sides.forEach(({ who, title }, i) => {
        const x = COLUMN_CENTERS[i];
        place(who, x, y + gaps.who);
        place(title, x, y + gaps.who + who.height + gaps.title);
      });
      y += columns + gaps.line;
      place(line, HALF, y);
      ops.push({ kind: "text", text: SITE_HOST, x: HALF, ...HOST, font: "body" });
      return ops;
    };
    return { faceSize, draw };
  };

  const fits = SCALES.map(attempt);
  const { draw } = fits.find((fit) => fit.faceSize >= MIN_VERSUS_FACE) ?? fits[fits.length - 1];
  return { ink: BASE.ink, paper: BASE.paper, ops: draw() };
}
