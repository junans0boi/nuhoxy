/**
 * 공유 미리보기(OG) 이미지에 담는 글(A8). 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴·이모지를 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import { SITE_DESCRIPTION, SITE_NAME } from "../site.ts";
import { EXTRA_ITEMS } from "../tests/hub.ts";
import type { Result, Test } from "../tests/types.ts";

export interface OgTile {
  emoji: string;
  /** #RRGGBB. 칸 바탕에 16%로 섞는다 */
  color: string;
}

export interface OgCard {
  /** 제목 위 작은 글 */
  eyebrow: string;
  title: string;
  /** 제목 아래 글 */
  line: string;
  /** #RRGGBB. 바탕에 22%로 섞는다. 없으면 회색 바탕 */
  color?: string;
  /** 흰 칸 안의 이모지 */
  emoji?: string;
  /** 흰 판 위의 이모지 칸 여러 개(홈) */
  tiles?: OgTile[];
  /** 장식 그림(흰 칸 대신) */
  art?: "tree";
}

/** 글자색은 저장 카드·화면 토큰과 같다(text-primary, text-muted, surface). */
export const OG_COLORS = { text: "#18181B", muted: "#5E5E66", fallback: "#F5F5F3" };

const extra = (key: string) => EXTRA_ITEMS.find((item) => item.key === key)!;

// ASCII, 라틴-1, 한글 음절·자모, 자주 쓰는 문장 부호. 이모지는 그리지 않는다.
const UNSUPPORTED = /[^ -~¡-ÿㄱ-ㆎ가-힣–—‘’“”…←-↓○●]/gu;

export const ogText = (value: string): string =>
  value.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();

export const HOME_CARD: OgCard = {
  eyebrow: "재미로 보는 테스트 모음",
  title: "너 혹시 ○○ 아니야?",
  line: SITE_DESCRIPTION.replace("너 혹시 ○○ 아니야? ", ""),
};

/** 홈: 열린 테스트의 이모지 칸을 4개까지 */
export const homeCard = (tests: readonly Test[]): OgCard => ({
  ...HOME_CARD,
  tiles: tests.slice(0, 4).map(({ emoji, color }) => ({ emoji, color })),
});

export const TREE_CARD: OgCard = {
  eyebrow: "크리스마스 트리 편지",
  title: "내 트리에 편지를 달아 줘",
  line: "12월 25일 0시에 열려요",
  color: "#4ADE80",
  art: "tree",
};

export const FORTUNE_CARD: OgCard = {
  eyebrow: "2027 신년운세",
  title: "너 혹시 2027년에 대박 날 줄 알아?",
  line: "총운 · 돈 · 일 · 연애, 한 줄 일침",
  color: extra("fortune").color,
  emoji: extra("fortune").emoji,
};

export const MINORITY_CARD: OgCard = {
  eyebrow: "소수파 밸런스게임",
  title: "너 혹시 정상이야?",
  line: "10문제면 소수파 지수 나옴",
  color: extra("minority").color,
  emoji: extra("minority").emoji,
};

export const testCard = (test: Test): OgCard => ({
  eyebrow: `${test.category} 테스트 · ${test.questions.length}문항`,
  title: test.title,
  line: test.subtitle,
  color: test.color,
  emoji: test.emoji,
});

export const resultCard = (test: Test, result: Result): OgCard => ({
  eyebrow: test.title,
  title: result.title,
  line: `“${result.punchline}”`,
  color: result.color,
  emoji: result.emoji,
});

/** 이미지의 대체 글 */
export const ogAlt = (card: OgCard): string => `${card.title} · ${SITE_NAME}`;
