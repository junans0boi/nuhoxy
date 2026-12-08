/** 트리 편지에서 브라우저와 서버가 함께 쓰는 값 (D18). */

export const ORNAMENTS = [
  { id: "star", emoji: "⭐", label: "별" },
  { id: "bell", emoji: "🔔", label: "종" },
  { id: "gift", emoji: "🎁", label: "선물" },
  { id: "cookie", emoji: "🍪", label: "쿠키" },
  { id: "sock", emoji: "🧦", label: "양말" },
] as const;

export type OrnamentId = (typeof ORNAMENTS)[number]["id"];

export const ornamentEmoji = (id: string): string => ORNAMENTS.find((item) => item.id === id)?.emoji ?? "⭐";

export const NICKNAME_MAX = 10;
export const BODY_MAX = 200;
export const LETTERS_PER_TREE = 50;
export const DAILY_TREES_PER_IP = 3;
export const DAILY_LETTERS_PER_IP = 20;

/** 화면과 서버가 같은 방식으로 글자 수를 센다(이모지 한 개가 두 글자로 세지지 않게). */
export const charCount = (text: string): number => Array.from(text.normalize("NFC")).length;

/** 비공개 키와 수정 토큰은 주소가 아니라 헤더로만 보낸다(D13). */
export const TREE_KEY_HEADER = "x-tree-key";
export const LETTER_TOKEN_HEADER = "x-letter-token";

export interface LetterInput {
  nickname: string;
  body: string;
  ornament: OrnamentId;
}

export interface Letter extends LetterInput {
  id: string;
  createdAt: string;
}

export interface PublicTree {
  ownerNickname: string;
  /** 공개 시각이 지나 쓰기·수정이 끝났다. */
  closed: boolean;
  full: boolean;
}

export type OwnerTree =
  | { revealed: false; ownerNickname: string; count: number; opensInMs: number }
  | { revealed: true; ownerNickname: string; count: number; letters: Letter[] };
