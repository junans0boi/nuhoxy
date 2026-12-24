/**
 * 공유 미리보기(OG) 이미지에 담는 글과 자리. 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴을 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import { hasStamp, stageLabel } from "../card/spec.ts";
import { balanceText, fitName, type FitText, leans } from "../card/text.ts";
import { caseLabel } from "../content/case-number.ts";
import type { TopicKey } from "../content/topics.ts";
import type { Item, Result } from "../content/types.ts";
import { SITE_DESCRIPTION } from "../site.ts";

export interface OgCard {
  /** 가장 큰 글. 편은 혐의 한 줄, 결과는 결과 이름 */
  title: string;
  /** 제목에서 형광펜을 그을 부분. 없으면 제목 전체에 긋는다. */
  mark?: string;
  /** 제목 아래 한 줄. 편은 콘텐츠 제목, 결과는 결과의 한 줄 */
  line: string;
  /** 결과 이름 위에 적는 콘텐츠 제목 */
  tab?: string;
  /** 오른쪽 증거물 그림의 이름(lib/design/evidence.ts) */
  art: string;
  /** 오른쪽 위의 작은 글. "사건 No.006" */
  caseNo?: string;
  /** 한 줄 아래의 작은 글. 단계가 있는 결과에만 있다. 예: "5단계 중 4단계" */
  stage?: string;
  /** "딱 걸림" 도장. 유형·단계 편의 결과에만 있다. */
  stamp?: boolean;
  /** 바탕색 */
  topic: TopicKey;
  /** charge는 두세 줄까지 고르게 나누고, name은 한 줄이나 두 줄로 가장 크게 놓는다. */
  kind: "charge" | "name";
}

// ASCII, 라틴-1, 한글 음절·자모, 자주 쓰는 문장 부호
const UNSUPPORTED = /[^ -~¡-ÿㄱ-ㆎ가-힣–—‘’“”…←-↓○●]/gu;

export const ogText = (value: string): string =>
  value.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();

export const HOME_CARD: OgCard = {
  // 이름은 그림 위쪽과 미리보기의 제목에 이미 있다. 여기서는 이 사이트가 무엇을 묻는지 보인다.
  kind: "charge",
  title: "너 혹시 이것도 했지?",
  mark: "이것도 했지",
  line: SITE_DESCRIPTION,
  art: "home",
  topic: "chat",
};

const caseText = (slug: string) => {
  const label = caseLabel(slug);
  return label && `사건 ${label}`;
};

/** 대화방에서 누르게 하는 것은 혐의다. 제목은 그 아래에 작게 둔다. */
export const itemCard = (item: Item): OgCard => ({
  kind: "charge",
  title: item.charge,
  mark: item.chargeMark,
  line: item.title,
  art: item.slug,
  caseNo: caseText(item.slug),
  topic: item.topic,
});

/** 결과 화면, 저장 이미지와 같은 순서다. 콘텐츠 제목, 결과 이름, 한 줄, 그 아래 작게 단계. */
export const resultCard = (item: Item, result: Result): OgCard => ({
  kind: "name",
  title: result.title,
  line: result.say,
  tab: item.title,
  art: item.slug,
  caseNo: caseText(item.slug),
  stage: stageLabel(item, result),
  stamp: hasStamp(item),
  topic: item.topic,
});

/**
 * 그림의 틀. 그리기(render.tsx)도 이 값으로 그린다. 편의 색으로 통째로 칠하고 위에는 글자 로고와 사건 번호,
 * 그 아래 왼쪽에 큰 제목, 오른쪽에 증거물 그림이 놓인다. 제목 아래의 작은 글은 그림 밑까지 가로를 다 쓴다.
 */
export const OG_FRAME = {
  width: 1200,
  height: 630,
  /** 로고 줄 */
  desk: { x: 64, y: 34, height: 60, logo: 50, caseNo: 30 },
  /** 글을 놓는 세로 자리 */
  content: { top: 112, bottom: 594 },
};
export const TEXT_X = OG_FRAME.desk.x;
export const TEXT_WIDTH = OG_FRAME.width - TEXT_X * 2;
/** 증거물 그림의 자리. 높이는 그림의 비율(evidence-image.ts)대로 */
export const ART = { width: 416, height: 321, gap: 16 };
/** 제목이 쓰는 너비. 그림이 나머지를 쓴다. */
export const TITLE_WIDTH = TEXT_WIDTH - ART.width - ART.gap;
export const TITLE_LEADING = 1.14;
export const LINE_LEADING = 1.35;
/** 제목(이나 그림)과 그 아래 한 줄 사이 */
export const TITLE_GAP = 16;
/** 한 줄과 단계 사이 */
export const STAGE_GAP = 6;
/** 도장. 증거물 그림의 오른쪽 아래에 겹쳐 찍는다. */
export const STAMP = { width: 218, height: 68, size: 41, rotate: -7 };
const LINE_SIZE = 42;
const STAGE_SIZE = 34;
export const TAB_SIZE = 36;
const TEXT_HEIGHT = OG_FRAME.content.bottom - OG_FRAME.content.top;

/** 글자 폭 어림(em). 생성기에는 재는 기능이 없다. 한글은 0.88em을 넘지 않는다. */
export const widthOf = (text: string): number =>
  [...text].reduce((sum, char) => sum + (char === " " ? 0.25 : /[.,!?'"‘’“”…]/.test(char) ? 0.42 : /[ -~]/.test(char) ? 0.7 : 0.88), 0);

/** 낱말 사이에서 많아야 count줄로 나누는 모든 방법 */
const splits = (words: readonly string[], count: number): string[][] => [
  [words.join(" ")],
  ...(count === 1 ? [] : words.slice(1).flatMap((_, i) => splits(words.slice(i + 1), count - 1).map((rest) => [words.slice(0, i + 1).join(" "), ...rest]))),
];

/**
 * 혐의를 작은 미리보기에서도 읽히게 네 줄까지 가운데 글자가 가장 커지는 쪽으로 놓는다.
 * 붙여 읽는 말이나 형광펜 자리가 두 줄로 갈리면, 글자가 꽤 커질 때만 그렇게 한다. 같으면 줄이 적은 쪽, 그다음 짧은 줄이 긴 쪽
 */
export function fitCharge(charge: string, height: number, mark = ""): FitText {
  const [{ size, lines }] = splits(charge.split(" "), 4)
    .map((lines) => {
      const widths = lines.map(widthOf);
      const size = Math.floor(Math.min(132, TITLE_WIDTH / Math.max(...widths), height / (lines.length * TITLE_LEADING)));
      const cut = !lines.some((line) => line.includes(mark));
      return { lines, shortest: Math.min(...widths), size, score: size * (leans(lines) ? 0.8 : 1) * (cut ? 0.85 : 1) };
    })
    .sort((a, b) => b.score - a.score || a.lines.length - b.lines.length || b.shortest - a.shortest);
  return { size, lines };
}

const small = (text: string, size: number): FitText => ({ size, lines: balanceText(ogText(text), TEXT_WIDTH / size, widthOf) });
/** 한 줄로 들어가면 줄이지 않고, 조금 넘치면 줄여서 한 줄로 만든다. */
const oneLine = (text: string, size: number): FitText => small(text, Math.max(34, Math.min(size, Math.floor(TEXT_WIDTH / widthOf(ogText(text))))));

export interface OgLayout {
  /** 결과 이름 위의 콘텐츠 제목 */
  tab?: FitText;
  title: FitText;
  /** 제목 아래 */
  under: FitText;
  /** 그 아래 작은 단계. 단계가 있는 결과에만 있다. */
  stage?: FitText;
  /** 제목과 그림이 나란히 놓이는 줄의 높이 */
  row: number;
  /** 글 전체의 높이 */
  height: number;
}

/** 줄 묶음의 높이 */
export const textHeight = (text: FitText, leading = LINE_LEADING): number => text.lines.length * text.size * leading;

/** 그림에 들어가는 글의 줄과 크기. 작은 글이 쓰고 남은 자리만큼 제목을 키운다. */
export function layoutOg(card: OgCard): OgLayout {
  const under = oneLine(card.line, LINE_SIZE);
  const stage = card.stage === undefined ? undefined : small(card.stage, STAGE_SIZE);
  const tab = card.tab === undefined ? undefined : small(card.tab, TAB_SIZE);
  const rest = TITLE_GAP + textHeight(under) + (stage ? STAGE_GAP + textHeight(stage) : 0);
  const room = TEXT_HEIGHT - rest;
  const tabHeight = tab ? textHeight(tab) : 0;
  const text = ogText(card.title);
  const title = card.kind === "charge" ? fitCharge(text, room, card.mark) : fitName(text, { width: TITLE_WIDTH, height: room - tabHeight, max: 150, leading: TITLE_LEADING }, widthOf);
  const row = Math.max(ART.height, tabHeight + textHeight(title, TITLE_LEADING));
  return { title, under, ...(tab && { tab }), ...(stage && { stage }), row, height: row + rest };
}

export interface Piece {
  text: string;
  marked: boolean;
}

/** 줄마다 형광펜을 그을 곳과 아닌 곳을 나눈다. 형광펜 자리가 두 줄에 걸치면 줄마다 이어 긋는다. */
export function markLines(lines: readonly string[], mark: string | undefined): Piece[][] {
  if (mark === undefined) return lines.map((text) => [{ text, marked: true }]);
  const from = lines.join(" ").indexOf(mark);
  const to = from + mark.length;
  let at = 0;
  return lines.map((line) => {
    const [a, b] = [from, to].map((edge) => Math.min(line.length, Math.max(0, edge - at)));
    at += line.length + 1;
    if (from < 0) return [{ text: line, marked: false }];
    return [
      { text: line.slice(0, a), marked: false },
      { text: line.slice(a, b), marked: true },
      { text: line.slice(b), marked: false },
    ].filter(({ text }) => text !== "");
  });
}
