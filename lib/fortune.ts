/**
 * 신년운세 계산(A3). 브라우저에서만 돌린다.
 * 생년월일은 인자로만 받고 어디에도 보내거나 저장하지 않는다(D10).
 */
import { LOVE, MONEY, OVERALL, PUNCHLINES, WORK, type Line, type Overall } from "../content/fortune.ts";

export const FORTUNE_YEAR = 2027;
export const MIN_BIRTH_YEAR = 1920;
export const MAX_BIRTH_YEAR = 2026;

export interface Birth {
  year: number;
  month: number;
  day: number;
}

export interface Fortune {
  overall: Overall;
  money: Line;
  work: Line;
  love: Line;
  punchline: string;
}

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function isValidBirth({ year, month, day }: Birth): boolean {
  return (
    [year, month, day].every(Number.isInteger) &&
    year >= MIN_BIRTH_YEAR &&
    year <= MAX_BIRTH_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

/** FNV-1a 뒤에 비트를 한 번 더 섞는다. 암호용이 아니라 같은 입력에 같은 번호를 주기 위한 값이다. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  }
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return (value ^ (value >>> 16)) >>> 0;
}

/** 같은 생년월일은 언제나 같은 결과. 날짜가 아니면 null */
export function readFortune(birth: Birth): Fortune | null {
  if (!isValidBirth(birth)) return null;
  const seed = `${FORTUNE_YEAR}:${birth.year}-${birth.month}-${birth.day}`;
  const pick = <T,>(pool: readonly T[], part: string) => pool[hash(`${seed}:${part}`) % pool.length];
  return {
    overall: pick(OVERALL, "overall"),
    money: pick(MONEY, "money"),
    work: pick(WORK, "work"),
    love: pick(LOVE, "love"),
    punchline: pick(PUNCHLINES, "punchline"),
  };
}
