/**
 * 공유 미리보기(OG) 이미지에 담는 글과 그림. 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴을 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import { balanceText } from "../card/layout.ts";
import { stageLabel } from "../card/spec.ts";
import type { ColorKey, Face, Item, Result } from "../content/types.ts";
import { SITE_DESCRIPTION, SITE_NAME } from "../site.ts";

export interface OgCard {
  title: string;
  /** 제목 바로 아래 한 줄. 결과 그림에서는 결과의 한 줄이다. */
  line: string;
  /** 사이트 이름 옆에 적는 콘텐츠 제목. 결과 그림에만 있다. */
  eyebrow?: string;
  /** 한 줄 아래의 작은 글. 단계가 있는 결과에만 있다. 예: "5단계 중 4단계" */
  stage?: string;
  color: ColorKey;
  face: Face;
}

// ASCII, 라틴-1, 한글 음절·자모, 자주 쓰는 문장 부호
const UNSUPPORTED = /[^ -~¡-ÿㄱ-ㆎ가-힣–—‘’“”…←-↓○●]/gu;

export const ogText = (value: string): string =>
  value.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();

export const HOME_CARD: OgCard = {
  // 이름은 그림 위쪽과 미리보기의 제목에 이미 있다.
  title: "나는 뭐가 나올까?",
  line: SITE_DESCRIPTION,
  color: "yellow",
  face: { shape: "cloud", color: "white", eyes: "side", mouth: "smirk", extras: ["phone"] },
};

export const itemCard = (item: Item): OgCard => ({ title: item.title, line: item.tagline, color: item.color, face: item.face });

/** 결과 화면, 저장 이미지와 같은 순서다. 콘텐츠 제목, 결과 이름, 한 줄, 그 아래 작게 단계. */
export const resultCard = (item: Item, result: Result): OgCard => ({
  title: result.title,
  line: result.say,
  eyebrow: item.title,
  stage: stageLabel(item, result),
  color: result.color,
  face: result.face,
});

/**
 * 그림의 틀. 그리기(render.tsx)도 이 값으로 그린다. 왼쪽 글 칸의 위에는 사이트 이름 줄이, 가운데에는 제목부터 단계까지가 놓인다.
 * 글 칸은 위아래 여백 안에서 사이트 이름 줄, 틈, 가운데 글, 틈 순으로 쌓인다.
 */
export const OG_FRAME = { width: 1200, height: 630, padTop: 56, padBottom: 56, padLeft: 72, padRight: 56, face: 480, siteSize: 36, siteHeight: 44, gap: 16 };
/** 글이 들어가는 폭. 글 칸에서 조금 남긴다. 나머지는 얼굴 자리다. */
export const TEXT_WIDTH = OG_FRAME.width - OG_FRAME.padLeft - OG_FRAME.padRight - OG_FRAME.face - 12;
const MAX_TITLE = 128;
const LINE_SIZE = 38;
/** 한 줄 아래의 단계 */
const STAGE_SIZE = 32;
export const TITLE_LEADING = 1.12;
export const LINE_LEADING = 1.35;
/** 제목과 그 아래 한 줄 사이 */
export const TITLE_GAP = 20;
/** 한 줄과 단계 사이 */
export const STAGE_GAP = 12;
/** 제목부터 단계까지 쓸 수 있는 높이 */
const TEXT_HEIGHT = OG_FRAME.height - OG_FRAME.padTop - OG_FRAME.padBottom - OG_FRAME.siteHeight - OG_FRAME.gap * 2;

/** 글자 폭 어림(em). 생성기에는 재는 기능이 없다. 두 글꼴 모두 한글이 0.88em을 넘지 않는다. */
export const widthOf = (text: string): number =>
  [...text].reduce((sum, char) => sum + (char === " " ? 0.25 : /[.,!?'"‘’“”…]/.test(char) ? 0.42 : /[ -~]/.test(char) ? 0.7 : 0.88), 0);

/** 앞말에 붙여 읽는 한 글자. 둘째 줄이 "척 장인", "쪽 모범생"으로 시작하지 않게 한다. */
const LEANS_BACK = /^(척|쪽|속|밖|중|\d) /;

export interface OgText {
  size: number;
  lines: string[];
}

/** 대화방의 작은 미리보기에서도 읽히게, 한 줄과 두 줄 가운데 글자가 가장 커지는 쪽을 고른다. 같으면 한 줄, 그다음 고르게 나뉜 두 줄 */
export function fitTitle(title: string): OgText {
  const words = title.split(" ");
  const options = words
    .map((_, i) => [words.slice(0, i).join(" "), words.slice(i).join(" ")].filter(Boolean))
    .filter((lines) => !LEANS_BACK.test(lines[1] ?? ""));
  const [{ lines, size }] = options
    .map((lines) => {
      const longest = Math.max(...lines.map(widthOf));
      return { lines, longest, size: Math.min(MAX_TITLE, Math.floor(TEXT_WIDTH / longest)) };
    })
    .sort((a, b) => b.size - a.size || a.lines.length - b.lines.length || a.longest - b.longest);
  return { lines, size };
}

const lines = (text: string, size: number): OgText => ({ size, lines: balanceText(text, TEXT_WIDTH / size, widthOf) });

export const fitLine = (line: string): OgText => lines(line, LINE_SIZE);

export interface OgLayout {
  /** 맨 위 줄. 사이트 이름, 결과 그림이면 그 옆에 콘텐츠 제목 */
  top: string;
  title: OgText;
  /** 제목 바로 아래 */
  under: OgText;
  /** 그 아래 작은 단계. 단계가 있는 결과에만 있다. */
  stage?: OgText;
}

/** 줄 묶음의 높이 */
export const textHeight = (text: OgText, leading = LINE_LEADING): number => text.lines.length * text.size * leading;

/** 그림에 들어가는 글의 줄과 크기. 이름과 한 줄, 단계가 높이를 넘으면 이름을 조금 줄여 자리를 낸다. */
export function layoutOg(card: OgCard): OgLayout {
  const top = ogText(card.eyebrow === undefined ? SITE_NAME : `${SITE_NAME} · ${card.eyebrow}`);
  const title = fitTitle(ogText(card.title));
  const under = fitLine(ogText(card.line));
  const stage = card.stage === undefined ? undefined : lines(ogText(card.stage), STAGE_SIZE);
  const room = TEXT_HEIGHT - TITLE_GAP - textHeight(under) - (stage ? STAGE_GAP + textHeight(stage) : 0);
  const size = Math.min(title.size, Math.floor(room / (title.lines.length * TITLE_LEADING)));
  return { top, title: { ...title, size }, under, ...(stage && { stage }) };
}
