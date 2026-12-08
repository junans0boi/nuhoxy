/**
 * 브라우저에 두는 값: 중복 투표를 막는 토큰(localStorage)과 방금 고른 답(탭이 닫힐 때까지).
 * 처리방침의 "브라우저에 저장하는 정보"에 적혀 있다.
 */
const TOKEN_KEY = "nuhoxy:vote-token";
const ANSWERS_KEY = "nuhoxy:minority-answers";

/** 저장소가 막힌 브라우저에서도 화면 이동 동안은 유지된다. */
const memory = new Map<string, string>();

function read(storage: "localStorage" | "sessionStorage", key: string): string | null {
  try {
    return window[storage].getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(storage: "localStorage" | "sessionStorage", key: string, value: string): void {
  memory.set(key, value);
  try {
    window[storage].setItem(key, value);
  } catch {
    // memory만 쓴다.
  }
}

export function voteToken(): string {
  const saved = read("localStorage", TOKEN_KEY);
  if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  write("localStorage", TOKEN_KEY, token);
  return token;
}

export const saveAnswers = (answers: Record<string, number>) =>
  write("sessionStorage", ANSWERS_KEY, JSON.stringify(answers));

/** 저장한 JSON 문자열. 없으면 null */
export const readAnswers = () => read("sessionStorage", ANSWERS_KEY);
