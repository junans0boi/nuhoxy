/** 트리 편지 입력 검사: 글자 수(D18)와 욕설(D20). 통과한 값만 저장한다. */
import { BODY_MAX, charCount, type LetterInput, NICKNAME_MAX, ORNAMENTS } from "../tree/shared.ts";
import { ApiError } from "./http.ts";
import { assertClean } from "./profanity.ts";

const invalid = (message: string) => new ApiError(400, "invalid_input", message);

// 공백, 제어 문자, 폭 없는 글자만으로는 내용이 되지 않는다.
const VISIBLE = /[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\p{Script=Braille}]/u;

function text(value: unknown, label: string, max: number, multiline: boolean): string {
  if (typeof value !== "string") throw invalid(`${label} 적어 주세요.`);
  const cleaned = value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\p{Cc}/gu, (char) => (multiline && char === "\n" ? char : " "))
    .trim();
  if (!VISIBLE.test(cleaned)) throw invalid(`${label} 적어 주세요.`);
  if (charCount(cleaned) > max) throw invalid(`${label} ${max}자까지 쓸 수 있어요.`);
  assertClean(cleaned);
  return cleaned;
}

export const parseNickname = (value: unknown) => text(value, "닉네임을", NICKNAME_MAX, false);

export function parseLetter(input: Record<string, unknown>): LetterInput {
  const nickname = parseNickname(input.nickname);
  const body = text(input.body, "편지를", BODY_MAX, true);
  const ornament = ORNAMENTS.find((item) => item.id === input.ornament);
  if (!ornament) throw invalid("장식을 골라 주세요.");
  return { nickname, body, ornament: ornament.id };
}
