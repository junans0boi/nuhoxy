/**
 * 공유 미리보기(OG) 이미지에 담는 글(A8). 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴·이모지를 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import { SITE_DESCRIPTION, SITE_NAME } from "../site.ts";
import type { Result, Test } from "../tests/types.ts";

export interface OgCard {
  /** 제목 위 작은 글 */
  eyebrow: string;
  title: string;
  /** 제목 아래 강조 글 */
  line: string;
  /** #RRGGBB */
  color: string;
  /** 장식 그림 */
  art?: "tree";
}

export const OG_ACCENT = "#C8FF00";

// ASCII, 라틴-1, 한글 음절·자모, 자주 쓰는 문장 부호. 이모지는 그리지 않는다.
const UNSUPPORTED = /[^ -~¡-ÿㄱ-ㆎ가-힣–—‘’“”…←-↓○●]/gu;

export const ogText = (value: string): string =>
  value.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();

export const HOME_CARD: OgCard = {
  eyebrow: "재미로 보는 테스트 모음",
  title: "너 혹시 ○○ 아니야?",
  line: SITE_DESCRIPTION.replace("너 혹시 ○○ 아니야? ", ""),
  color: OG_ACCENT,
};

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
  color: "#A78BFA",
};

export const MINORITY_CARD: OgCard = {
  eyebrow: "소수파 밸런스게임",
  title: "너 혹시 정상이야?",
  line: "10문제면 소수파 지수 나옴",
  color: OG_ACCENT,
};

export const testCard = (test: Test): OgCard => ({
  eyebrow: `${test.category} 테스트 · ${test.questions.length}문항`,
  title: test.title,
  line: test.subtitle,
  color: test.color,
});

export const resultCard = (test: Test, result: Result): OgCard => ({
  eyebrow: test.title,
  title: result.title,
  line: `“${result.punchline}”`,
  color: result.color,
});

/** 이미지의 대체 글 */
export const ogAlt = (card: OgCard): string => `${card.title} · ${SITE_NAME}`;
