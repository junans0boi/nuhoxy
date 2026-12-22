/**
 * 푸는 중인 답과 방금 나온 결과를 이 탭에만 둔다(sessionStorage). 서버로 보내지 않는다.
 * 저장소가 막힌 브라우저에서도 화면을 옮겨 다니는 동안은 메모리로 유지된다.
 */
import type { Reason } from "../content/score.ts";

const memory = new Map<string, string>();
const listeners = new Set<() => void>();

const answersKey = (slug: string) => `play:answers:${slug}`;
const outcomeKey = (slug: string) => `play:outcome:${slug}`;

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string | null): void {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // 메모리만 쓴다.
  }
  listeners.forEach((listener) => listener());
}

/** useSyncExternalStore용. 아래 raw 값들이 바뀌면 부른다. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

export const readAnswers = (slug: string): string | null => read(answersKey(slug));

/**
 * 저장된 답을 푼다. 콘텐츠가 바뀌어 맞지 않는 답부터는 버린다.
 * @param counts 문항마다의 보기 수
 */
export function parseAnswers(raw: string | null, counts: readonly number[]): number[] {
  const value = parse(raw);
  if (!Array.isArray(value)) return [];
  const bad = counts.findIndex((count, i) => !Number.isInteger(value[i]) || value[i] < 0 || value[i] >= count);
  return value.slice(0, bad === -1 ? counts.length : bad);
}

export const clearAnswers = (slug: string): void => write(answersKey(slug), null);

export const saveAnswers = (slug: string, answers: readonly number[]): void => write(answersKey(slug), JSON.stringify(answers));

/** 방금 끝낸 결과 */
export interface Outcome {
  /** 결과 key */
  key: string;
  /** 이 결과가 나온 이유가 된 답 */
  reason?: Reason;
}

export const readOutcome = (slug: string): string | null => read(outcomeKey(slug));

export function parseOutcome(raw: string | null): Outcome | null {
  const value = parse(raw) as Partial<Outcome> | null;
  if (typeof value?.key !== "string") return null;
  const reason = value.reason;
  const complete = typeof reason?.question === "string" && typeof reason.choice === "string";
  return { key: value.key, ...(complete && { reason }) };
}

/** 콘텐츠를 끝냈을 때 모든 형식이 이 함수를 거친다. */
export const saveOutcome = (slug: string, outcome: Outcome): void => write(outcomeKey(slug), JSON.stringify(outcome));

export const clearOutcome = (slug: string): void => write(outcomeKey(slug), null);
