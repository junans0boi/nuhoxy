/**
 * 공유 미리보기(OG) 이미지에 담는 글과 그림. 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴을 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import { balanceText } from "../card/layout.ts";
import { stageLabel } from "../card/spec.ts";
import type { ColorKey, Face, Item, Result } from "../content/types.ts";
import { SITE_DESCRIPTION } from "../site.ts";

export interface OgCard {
  title: string;
  /** 제목 아래 한 줄. say가 있으면 그림 맨 아래로 내려간다. */
  line: string;
  /** 결과의 한 줄. 결과 이름 바로 아래에 놓인다. */
  say?: string;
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

export const resultCard = (item: Item, result: Result): OgCard => ({
  title: result.title,
  line: [item.title, stageLabel(item, result)].filter(Boolean).join(", "),
  say: result.say,
  color: result.color,
  face: result.face,
});

/** 글이 들어가는 폭. 나머지는 얼굴 자리다. */
const TEXT_WIDTH = 580;
const MAX_TITLE = 128;
const LINE_SIZE = 38;
/** 결과 그림 맨 아래의 콘텐츠 제목 */
const FOOT_SIZE = 32;
export const TITLE_LEADING = 1.12;
export const LINE_LEADING = 1.35;
/** 제목과 그 아래 한 줄 사이 */
export const TITLE_GAP = 20;
/** 제목부터 맨 아랫줄까지 쓸 수 있는 높이. 그림 높이에서 위아래 여백, 사이트 이름, 사이 틈을 뺀 값이다. */
const TEXT_HEIGHT = 630 - 56 * 2 - 44 - 16 * 2;

/** 글자 폭 어림(em). 생성기에는 재는 기능이 없다. 두 글꼴 모두 한글이 0.88em을 넘지 않는다. */
const widthOf = (text: string): number =>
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
  title: OgText;
  /** 제목 바로 아래 */
  under: OgText;
  /** 그림 맨 아래. 결과 그림에만 있다. */
  foot?: OgText;
}

/** 그림에 들어가는 글의 줄과 크기. 결과 그림은 이름 아래에 한 줄이, 맨 아래에 콘텐츠 제목이 놓인다. */
export function layoutOg(card: OgCard): OgLayout {
  const title = fitTitle(ogText(card.title));
  if (card.say === undefined) return { title, under: fitLine(ogText(card.line)) };
  const under = fitLine(ogText(card.say));
  const foot = lines(ogText(card.line), FOOT_SIZE);
  // 이름이 두 줄이고 한 줄도 길면 이름을 조금 줄여 자리를 낸다.
  const heightOf = (text: OgText) => text.lines.length * text.size * LINE_LEADING;
  const room = TEXT_HEIGHT - heightOf(foot) - heightOf(under) - TITLE_GAP;
  return { title: { ...title, size: Math.min(title.size, Math.floor(room / (title.lines.length * TITLE_LEADING))) }, under, foot };
}
