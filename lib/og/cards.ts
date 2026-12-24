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
  /** 제목 아래 한 줄 */
  line: string;
  /** 색인에 적는 콘텐츠 제목. 홈에는 없다. */
  tab?: string;
  /** 오른쪽 위의 작은 글. "사건 No.006" */
  caseNo?: string;
  /** 한 줄 아래의 작은 글. 단계가 있는 결과에만 있다. 예: "5단계 중 4단계" */
  stage?: string;
  /** "혐의 인정" 도장. 유형·단계 편의 결과에만 있다. */
  stamp?: boolean;
  /** 책상과 색인 글자의 색. 홈에는 없다. */
  topic?: TopicKey;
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
};

const caseText = (slug: string) => {
  const label = caseLabel(slug);
  return label && `사건 ${label}`;
};

/** 대화방에서 누르게 하는 것은 혐의다. 제목은 색인에, 소개 한 줄은 아래에 작게 둔다. */
export const itemCard = (item: Item): OgCard => ({
  kind: "charge",
  title: item.charge,
  mark: item.chargeMark,
  line: item.tagline,
  tab: item.title,
  caseNo: caseText(item.slug),
  topic: item.topic,
});

/** 결과 화면, 저장 이미지와 같은 순서다. 콘텐츠 제목, 결과 이름, 한 줄, 그 아래 작게 단계. */
export const resultCard = (item: Item, result: Result): OgCard => ({
  kind: "name",
  title: result.title,
  line: result.say,
  tab: item.title,
  caseNo: caseText(item.slug),
  stage: stageLabel(item, result),
  stamp: hasStamp(item),
  topic: item.topic,
});

/**
 * 그림의 틀. 그리기(render.tsx)도 이 값으로 그린다. 위에는 글자 로고와 사건 번호, 그 아래에 색인이 달린 흰 판정서가 놓인다.
 * 판정서는 저장 이미지처럼 조금 기울고 그림 아래로 잘려 나간다. 글은 모두 그림 안에 있다.
 */
export const OG_FRAME = {
  width: 1200,
  height: 630,
  /** 로고 줄 */
  desk: { x: 56, y: 26, height: 60, logo: 50, caseNo: 30 },
  tab: { height: 54, size: 32, padX: 32 },
  /** 색인 아래 흰 종이의 자리. 아래는 그림 밖까지 이어진다. */
  sheet: { x: 40, y: 152, width: 1120, height: 540, padX: 52, rotate: -1 },
  /** 글을 놓는 세로 자리 */
  content: { top: 172, bottom: 600 },
};
export const TEXT_X = OG_FRAME.sheet.x + OG_FRAME.sheet.padX;
export const TEXT_WIDTH = OG_FRAME.sheet.width - OG_FRAME.sheet.padX * 2;
export const TITLE_LEADING = 1.14;
export const LINE_LEADING = 1.35;
/** 제목과 그 아래 한 줄 사이 */
export const TITLE_GAP = 18;
/** 한 줄과 단계 사이 */
export const STAGE_GAP = 10;
/** 도장. row는 이름 위에 한 줄을 쓸 때의 높이, gap은 옆에 놓일 때 이름과의 사이 */
export const STAMP = { width: 238, height: 72, size: 44, rotate: -5, row: 88, gap: 40 };
const LINE_SIZE = 40;
const STAGE_SIZE = 34;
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
 * 혐의를 작은 미리보기에서도 읽히게 세 줄까지 가운데 글자가 가장 커지는 쪽으로 놓는다.
 * 붙여 읽는 말이나 형광펜 자리가 두 줄로 갈리면, 글자가 꽤 커질 때만 그렇게 한다. 같으면 줄이 적은 쪽, 그다음 짧은 줄이 긴 쪽
 */
export function fitCharge(charge: string, height: number, mark = ""): FitText {
  const [{ size, lines }] = splits(charge.split(" "), 3)
    .map((lines) => {
      const widths = lines.map(widthOf);
      const size = Math.floor(Math.min(132, TEXT_WIDTH / Math.max(...widths), height / (lines.length * TITLE_LEADING)));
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
  title: FitText;
  /** 제목 바로 아래 */
  under: FitText;
  /** 그 아래 작은 단계. 단계가 있는 결과에만 있다. */
  stage?: FitText;
  /** 이름 위에 도장이 쓰는 줄의 높이. 도장이 첫 줄 옆에 놓이면 0 */
  stampRow: number;
  /** 도장 줄까지 더한, 글 전체의 높이 */
  height: number;
}

/** 줄 묶음의 높이 */
export const textHeight = (text: FitText, leading = LINE_LEADING): number => text.lines.length * text.size * leading;

/** 그림에 들어가는 글의 줄과 크기. 한 줄과 단계가 쓰고 남은 자리만큼 제목을 키운다. */
export function layoutOg(card: OgCard): OgLayout {
  const under = oneLine(card.line, LINE_SIZE);
  const stage = card.stage === undefined ? undefined : small(card.stage, STAGE_SIZE);
  const rest = TITLE_GAP + textHeight(under) + (stage ? STAGE_GAP + textHeight(stage) : 0);
  const text = ogText(card.title);
  const room = TEXT_HEIGHT - rest;
  const name = (stampRow: number, firstWidth = TEXT_WIDTH) => ({
    stampRow,
    title: fitName(text, { width: TEXT_WIDTH, height: room - stampRow, max: 168, leading: TITLE_LEADING, firstWidth }, widthOf),
  });
  // 도장은 이름의 첫 줄 오른쪽에 찍는다. 첫 줄이 길면 이름 위에 한 줄 자리를 낸다. 이름이 커지는 쪽을 고른다.
  const [{ title, stampRow }] =
    card.kind === "charge"
      ? [{ title: fitCharge(text, room, card.mark), stampRow: 0 }]
      : card.stamp
        ? [name(0, TEXT_WIDTH - STAMP.width - STAMP.gap), name(STAMP.row)].sort((a, b) => b.title.size - a.title.size)
        : [name(0)];
  return { title, under, ...(stage && { stage }), stampRow, height: stampRow + rest + textHeight(title, TITLE_LEADING) };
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
