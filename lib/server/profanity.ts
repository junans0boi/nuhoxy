/**
 * 욕설 필터 (D20). 공백·기호를 없앤 뒤 목록의 낱말이 들어 있는지 본다.
 * 완벽한 차단이 목적이 아니라 흔한 욕설을 막는 것이며, 남는 것은 신고(D21)로 처리한다.
 * 평범한 말을 막지 않도록 뜻이 여러 개인 낱말(새끼, 미친, 씹, 꺼져 등)은 단독으로 넣지 않는다.
 */
import { ApiError } from "./http.ts";

const WORDS = [
  "시발", "씨발", "씨빨", "씨팔", "시팔", "씨벌", "씨바알", "쓰발", "ㅅㅂ", "ㅆㅂ",
  "병신", "븅신", "빙신", "ㅂㅅ", "ㅄ",
  "지랄", "ㅈㄹ", "존나", "ㅈㄴ",
  "개새끼", "개새기", "개색기", "개색끼", "개쉐이", "개년", "개놈", "개자식",
  "썅", "쌍년", "쌍놈", "씹새", "씹년", "씹놈", "씹할", "씹창",
  "좆", "좇같", "보지년", "창녀", "창년", "걸레년",
  "미친놈", "미친년", "또라이", "호로새끼", "호로자식",
  "니애미", "니애비", "느금마", "니미럴", "엠창", "애미뒤", "애비뒤",
  "fuck", "shit", "bitch", "asshole", "cunt", "nigger", "motherfucker",
];

/** 띄어쓰기를 없애면서 생기는 우연한 일치. 검사 전에 걷어낸다. */
const ALLOWED = [
  "시발점", "시발역", "다시발", "혹시발", "역시발", "잠시발", "즉시발", "당시발", "동시발",
  "아저씨발", "아가씨발", "날씨발", "아저씨팔", "아가씨팔",
  "다시팔", "역시팔", "무지개색", "안개새", "번개새",
];

// 호환 자모(ㅅ)와 조합형 자모가 같아지도록 목록과 입력을 똑같이 정규화한다.
const fold = (text: string) => text.normalize("NFKC").toLowerCase();

const words = WORDS.map(fold);
const allowed = ALLOWED.map(fold);

function hits(text: string): boolean {
  let rest = text;
  for (const phrase of allowed) rest = rest.replaceAll(phrase, "|");
  return words.some((word) => rest.includes(word));
}

export function containsProfanity(text: string): boolean {
  if (text.includes("🖕")) return true;
  // 한글 채움 문자(U+3164 등)는 안 보이면서 글자로 분류되므로 먼저 뺀다.
  const visible = text.replace(/\p{Default_Ignorable_Code_Point}/gu, "");
  const letters = fold(visible).replace(/[^\p{L}\p{N}]/gu, "");
  // "씨1발"처럼 숫자를 끼운 경우도 본다.
  return hits(letters) || hits(letters.replace(/\p{N}/gu, ""));
}

/** 하나라도 걸리면 400. 저장하기 전에 부른다. */
export function assertClean(...texts: string[]): void {
  if (texts.some(containsProfanity)) {
    throw new ApiError(400, "profanity", "사용할 수 없는 표현이 있어요. 고쳐서 다시 시도해 주세요.");
  }
}
