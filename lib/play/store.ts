/**
 * 푸는 중인 답과 방금 나온 결과를 이 탭에만 둔다(sessionStorage). 서버로 보내지 않는다.
 * 끝낸 결과의 key는 보관함(saved.ts)에도 남는다.
 */
import type { Reason } from "../content/score.ts";
import { addSaved } from "./saved.ts";
import { parse, read as readFrom, write as writeTo } from "./storage.ts";

/** useSyncExternalStore용. 아래 raw 값들이 바뀌면 부른다. */
export { subscribe } from "./storage.ts";

const answersKey = (slug: string) => `play:answers:${slug}`;
const outcomeKey = (slug: string) => `play:outcome:${slug}`;

const read = (key: string) => readFrom("sessionStorage", key);
const write = (key: string, value: string | null) => writeTo("sessionStorage", key, value);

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

/** 콘텐츠를 끝냈을 때 모든 형식이 이 함수를 거친다. 보관함에는 결과 key와 날짜만 남는다. */
export function saveOutcome(slug: string, outcome: Outcome): void {
  write(outcomeKey(slug), JSON.stringify(outcome));
  addSaved(slug, outcome.key);
}

/** 보관함에서 고른 결과를 내 결과로 연다. 방금 나온 바로 그 결과면 이유까지 남아 있으므로 그대로 둔다. */
export function reopenOutcome(slug: string, key: string): void {
  if (parseOutcome(readOutcome(slug))?.key !== key) write(outcomeKey(slug), JSON.stringify({ key } satisfies Outcome));
}

export const clearOutcome = (slug: string): void => write(outcomeKey(slug), null);
