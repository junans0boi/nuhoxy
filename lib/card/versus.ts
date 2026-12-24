/**
 * 대결 한 장(1080×1920)의 배치. 판정서 한 장에 두 결과를 나란히 놓는다. 왼쪽은 나, 오른쪽은 친구다.
 * 매운 줄, 단계 숫자, 이긴 쪽 표시는 넣지 않는다. 받은 사람이 올려도 보낸 사람의 낮은 결과가 놀림감이 되지 않게 한다.
 */
import type { TopicKey } from "../content/topics.ts";
import { BASE } from "../design/colors.ts";
import type { Versus } from "../play/versus.ts";
import {
  INNER_WIDTH,
  INNER_X,
  layoutSheet,
  linesPart,
  MAX_INNER_HEIGHT,
  type Measure,
  type Part,
  SHEET_TEXT,
  type SheetLayout,
  stackHeight,
  textPart,
  type TextStyle,
} from "./sheet.ts";
import { fitName } from "./text.ts";

export interface VersusSide {
  /** "나" 또는 "친구" */
  who: string;
  title: string;
}

/** 있으면 더 들어가는 것. 없어도 그림은 만들어진다. */
export interface VersusExtra {
  /** 혐의 한 줄 */
  charge?: string;
  /** 주제. 책상 색이 된다. */
  topic?: TopicKey;
  /** "No.006" */
  caseNo?: string;
}

export interface VersusSpec extends VersusExtra {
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

/** @param extra 혐의, 주제, 사건 번호. Item을 그대로 넘기지 말고 세 칸만 넘긴다(그림을 다시 만들지 정하는 열쇠가 된다). */
export const versusSpec = (eyebrow: string, { me, friend, headline, line }: Versus, { charge, topic, caseNo }: VersusExtra = {}): VersusSpec => ({
  versus: true,
  eyebrow,
  headline,
  line,
  me: { who: "나", title: me.title },
  friend: { who: "친구", title: friend.title },
  ...(charge && { charge }),
  ...(topic && { topic }),
  ...(caseNo && { caseNo }),
});

const CHARGE_HEADING = "혐의";
const HEADLINE_HEADING = "둘이 붙어 본 결과";
/** 두 칸과 그 사이 */
const GUTTER = 28;
const COLUMN = { width: (INNER_WIDTH - GUTTER) / 2, pad: 28, padY: 36 };
/** 한쪽 결과 이름이 들어가는 너비 */
export const COLUMN_WIDTH = COLUMN.width - COLUMN.pad * 2;
const VERSUS_NAME = { max: 92, leading: 1.16 } as const;
/** 이보다 작아지지 않는다(테스트가 모든 편에서 본다). */
export const MIN_VERSUS_NAME = 48;

export function layoutVersus(spec: VersusSpec, measure: Measure): SheetLayout {
  const text = (value: string, style: TextStyle) => textPart(value, style, measure);
  const em = (value: string) => measure(value, 100, "title") / 100;
  const heading = { size: 30, leading: 1.3, role: "strong", color: BASE.muted } as const;

  // 두 이름은 같은 크기로 놓는다. 한쪽이 커 보이면 이긴 쪽처럼 읽힌다.
  const room = { width: COLUMN_WIDTH, height: Infinity, ...VERSUS_NAME };
  const sides = [spec.me, spec.friend].map((side) => ({ ...side, fit: fitName(side.title, room, em) }));
  const size = Math.min(...sides.map(({ fit }) => fit.size));
  const lineCount = Math.max(...sides.map(({ fit }) => fit.lines.length));
  const names = lineCount * size * VERSUS_NAME.leading;
  const whoHeight = 40 * 1.3;
  const height = COLUMN.padY * 2 + whoHeight + 14 + names;
  const columns: Part = {
    gap: 40,
    height,
    draw: (y) =>
      sides.flatMap(({ who, fit }, i) => {
        const left = INNER_X + i * (COLUMN.width + GUTTER);
        const x = left + COLUMN.pad;
        return [
          { kind: "box" as const, x: left, y, width: COLUMN.width, height, radius: 24, color: BASE.desk },
          ...linesPart([who], { size: 40, leading: 1.3, role: "strong", color: BASE.muted, x }, measure).draw(y + COLUMN.padY),
          ...linesPart(fit.lines, { size, leading: VERSUS_NAME.leading, role: "title", x, highlight: true }, measure).draw(y + COLUMN.padY + whoHeight + 14),
        ];
      }),
  };

  const rule: Part = { gap: 36, height: 4, draw: (y) => [{ kind: "box", x: INNER_X, y, width: INNER_WIDTH, height: 4, radius: 2, color: BASE.ink }] };
  const charge = spec.charge ? [text(CHARGE_HEADING, heading), text(spec.charge, { size: 50, leading: 1.24, role: "title", gap: 6 }), rule] : [];
  const caption = text(HEADLINE_HEADING, { ...heading, gap: 32 });
  const line = text(spec.line, { size: 46, leading: 1.36, role: "strong", gap: 40 });
  const headlineGap = 8;
  const rest = stackHeight([...charge, caption, columns, line]) + headlineGap;
  const headline = fitName(spec.headline, { width: INNER_WIDTH, height: MAX_INNER_HEIGHT - rest, max: 132, leading: 1.14 }, em);
  return layoutSheet(
    spec,
    [...charge, caption, linesPart(headline.lines, { size: headline.size, leading: 1.14, role: "title", gap: headlineGap }, measure), columns, line],
    measure,
  );
}

/** 그림에 들어가는 모든 글. 그리기 전에 이 글자들의 글꼴을 받는다. */
export const versusText = ({ eyebrow, headline, line, me, friend, charge = "", caseNo = "" }: VersusSpec): string =>
  [SHEET_TEXT, CHARGE_HEADING, HEADLINE_HEADING, eyebrow, headline, line, me.who, me.title, friend.who, friend.title, charge, caseNo].join("");
