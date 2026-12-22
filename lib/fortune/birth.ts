/**
 * 생년월일 8자리 읽기. 브라우저에서만 쓴다.
 * 값은 인자로만 받는다. 저장하거나, 보내거나, 오류 기록에 남기지 않는다.
 */
import { kstDate } from "../time.ts";

export const BIRTH_LENGTH = 8;
const FIRST_YEAR = 1900;

/** 붙여 넣은 "2003.05.14"에서도 숫자만 남긴다. 전각 숫자(２００３)도 읽는다. */
export const birthDigits = (text: string): string => text.normalize("NFKC").replace(/\D/g, "").slice(0, BIRTH_LENGTH);

const lastDay = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/**
 * 읽을 수 없으면 무엇을 고치면 되는지 알려 준다.
 * @param digits birthDigits를 거친 숫자
 * @param today KST 오늘 "YYYY-MM-DD"
 */
export function birthProblem(digits: string, today: string = kstDate()): string | null {
  if (digits === "") return "생년월일을 숫자 8자리로 적어 주세요.";
  if (digits.length < BIRTH_LENGTH) return "8자리가 필요해요. 2003년 5월 14일이면 20030514로 적어 주세요.";

  const year = Number(digits.slice(0, 4));
  const month = Number(digits.slice(4, 6));
  const day = Number(digits.slice(6));
  if (year < FIRST_YEAR) return `태어난 연도를 확인해 주세요. ${FIRST_YEAR}년부터 볼 수 있어요.`;
  if (month < 1 || month > 12) return "월을 확인해 주세요. 01부터 12까지 적을 수 있어요.";
  const last = lastDay(year, month);
  if (day < 1 || day > last) return `일을 확인해 주세요. ${year}년 ${month}월은 ${last}일까지 있어요.`;
  if (digits > today.replaceAll("-", "")) return "아직 오지 않은 날이에요. 태어난 연도를 확인해 주세요.";
  return null;
}

/** 버튼에 쓰는 "2003년 5월 14일" */
export const birthLabel = (digits: string): string =>
  `${Number(digits.slice(0, 4))}년 ${Number(digits.slice(4, 6))}월 ${Number(digits.slice(6))}일`;
