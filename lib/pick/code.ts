/**
 * 링크에 담는 코드. 문제(?p=)는 6자, 채점표(?s=)는 8자나 11자다.
 *
 *   문제    형식 콘텐츠버전 문제(3)                 검사
 *   채점표  형식 콘텐츠버전 문제(3) 추측(2) [답(3)] 검사
 *
 * 답은 무늬(salt)와 섞어 주소만 보고는 읽히지 않는다. 이 파일을 보면 풀 수 있으므로 비밀은 아니다.
 * 이름, 글, 사람을 구별하는 값은 담지 않는다.
 */

/** 0이면 a, 1이면 b */
export type Side = 0 | 1;

/** 다섯 문항에 고른 답 한 벌 */
export interface Quiz {
  picks: readonly Side[];
  /** 0~SALTS-1. 답이 같은 두 사람의 링크가 서로 달라 보이게 한다. */
  salt: number;
}

export interface Sheet {
  /** 맞힐 문제. 문제를 낸 사람의 답 */
  quiz: Quiz;
  /** 맞힌 사람의 추측 */
  guesses: readonly Side[];
  /** 맞힌 사람이 고른 자기 답. 있으면 받은 사람이 바로 이어서 맞힌다. */
  mine?: Quiz;
  /** 문제를 낸 사람이 앞서 mine을 맞힌 개수. 서로 한 번씩 맞혔다는 뜻이다. */
  back?: number;
}

export const QUESTIONS = 5;
export const SALTS = 930;

/** 헷갈리는 0 o 1 l i를 뺀 31자. 31이 소수라 검사 글자가 한 글자 오타와 두 글자 뒤바뀜을 모두 잡는다. */
const LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";
const BASE = LETTERS.length;
/** 코드 구조를 바꾸면 올린다. */
const FORMAT = 8;

const QUIZ = { size: BASE ** 3, times: 17389 };
const GUESS = { size: BASE ** 2, times: 587 };
const NO_BACK = QUESTIONS + 1;

const toBits = (picks: readonly Side[]): number => picks.reduce<number>((bits, side) => bits * 2 + side, 0);
const fromBits = (bits: number): Side[] => Array.from({ length: QUESTIONS }, (_, i) => ((bits >> (QUESTIONS - 1 - i)) & 1) as Side);
const mask = (salt: number): number => (salt * 11 + (salt >> 5)) % 32;

function write(value: number, length: number): string {
  let text = "";
  for (let i = 0; i < length; i++, value = Math.floor(value / BASE)) text = LETTERS[value % BASE] + text;
  return text;
}
const read = (text: string): number => [...text].reduce((value, letter) => value * BASE + LETTERS.indexOf(letter), 0);

/** 이웃한 값이 비슷한 글자가 되지 않게 size 안에서 자리를 섞는다. times가 31의 배수만 아니면 되돌릴 수 있다. */
const shuffle = (value: number, { size, times }: typeof QUIZ): number => (value * times) % size;
function unshuffle(value: number, { size, times }: typeof QUIZ): number {
  // 확장 유클리드로 times의 역원 x를 구해 곱한다.
  let [a, b, x, y] = [times, size, 1, 0];
  while (b > 0) [a, b, x, y] = [b, a % b, y, x - Math.floor(a / b) * y];
  return (value * ((x + size) % size)) % size;
}

const writeQuiz = ({ picks, salt }: Quiz): string => write(shuffle(salt * 32 + (toBits(picks) ^ mask(salt)), QUIZ), 3);
function readQuiz(text: string): Quiz | null {
  const value = unshuffle(read(text), QUIZ);
  const salt = value >> 5;
  return salt < SALTS ? { picks: fromBits((value & 31) ^ mask(salt)), salt } : null;
}

const checkLetter = (body: string): string =>
  LETTERS[[...body].reduce((sum, letter, i) => sum + (i + 1) * LETTERS.indexOf(letter), 0) % BASE];

function seal(version: number, body: string): string {
  const code = LETTERS[FORMAT] + LETTERS[version % BASE] + body;
  return code + checkLetter(code);
}

/** 검사를 통과하면 알맹이, 아니면 null */
function open(code: string | null | undefined, version: number, lengths: readonly number[]): string | null {
  if (!code || !lengths.includes(code.length - 3) || [...code].some((letter) => !LETTERS.includes(letter))) return null;
  if (checkLetter(code.slice(0, -1)) !== code.at(-1)) return null;
  if (code[0] !== LETTERS[FORMAT] || code[1] !== LETTERS[version % BASE]) return null;
  return code.slice(2, -1);
}

/** @param version 콘텐츠의 version. 다르면 풀리지 않는다. */
export const encodeQuiz = (quiz: Quiz, version: number): string => seal(version, writeQuiz(quiz));

/** 깨졌거나 버전이 다르면 null */
export function decodeQuiz(code: string | null | undefined, version: number): Quiz | null {
  const body = open(code, version, [3]);
  return body ? readQuiz(body) : null;
}

export function encodeSheet({ quiz, guesses, mine, back }: Sheet, version: number): string {
  // 돌려준 점수는 상대가 맞힌 답(mine)이 있을 때만 뜻이 있다.
  const score = mine && back !== undefined ? back : NO_BACK;
  const guess = write(shuffle(score * 32 + (toBits(guesses) ^ mask(quiz.salt)), GUESS), 2);
  return seal(version, writeQuiz(quiz) + guess + (mine ? writeQuiz(mine) : ""));
}

/** 깨졌거나 버전이 다르면 null */
export function decodeSheet(code: string | null | undefined, version: number): Sheet | null {
  const body = open(code, version, [5, 8]);
  if (!body) return null;
  const quiz = readQuiz(body.slice(0, 3));
  const guess = unshuffle(read(body.slice(3, 5)), GUESS);
  const back = guess >> 5;
  const mine = body.length > 5 ? readQuiz(body.slice(5)) : undefined;
  if (!quiz || mine === null || back > NO_BACK || (!mine && back !== NO_BACK)) return null;
  return {
    quiz,
    guesses: fromBits((guess & 31) ^ mask(quiz.salt)),
    ...(mine && { mine }),
    ...(back !== NO_BACK && { back }),
  };
}

/** 맞힌 개수 */
export const countHits = ({ quiz, guesses }: Pick<Sheet, "quiz" | "guesses">): number =>
  quiz.picks.filter((side, i) => side === guesses[i]).length;
