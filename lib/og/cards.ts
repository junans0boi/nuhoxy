/**
 * 공유 미리보기(OG) 이미지에 담는 글과 그림. 그리기는 render.tsx가 한다.
 *
 * 이미지 생성기는 글꼴에 없는 글자를 만나면 외부에서 글꼴을 내려받는다.
 * 빌드 중 외부 요청이 없어야 하므로 ogText가 Pretendard에 있는 글자만 남긴다.
 */
import type { ColorKey, Face, Item, Result } from "../content/types.ts";
import { SITE_DESCRIPTION, SITE_NAME } from "../site.ts";

export interface OgCard {
  title: string;
  /** 제목 아래 한 줄 */
  line: string;
  color: ColorKey;
  face: Face;
}

// ASCII, 라틴-1, 한글 음절·자모, 자주 쓰는 문장 부호
const UNSUPPORTED = /[^ -~¡-ÿㄱ-ㆎ가-힣–—‘’“”…←-↓○●]/gu;

export const ogText = (value: string): string =>
  value.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();

export const HOME_CARD: OgCard = {
  title: SITE_NAME,
  line: SITE_DESCRIPTION,
  color: "yellow",
  face: { shape: "cloud", color: "white", eyes: "side", mouth: "smirk", extras: ["phone"] },
};

export const itemCard = (item: Item): OgCard => ({ title: item.title, line: item.tagline, color: item.color, face: item.face });

export const resultCard = (item: Item, result: Result): OgCard => ({
  title: result.title,
  line: item.title,
  color: result.color,
  face: result.face,
});
