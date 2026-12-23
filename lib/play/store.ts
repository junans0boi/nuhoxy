/**
 * 푸는 중인 답과 방금 나온 결과를 이 탭에만 둔다(sessionStorage). 서버로 보내지 않는다.
 * 끝낸 결과의 key는 보관함(saved.ts)에도 남는다.
 */
import type { Reason } from "../content/score.ts";
import { addSaved, parseSaved, SAVED_KEY } from "./saved.ts";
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
  /** 모의고사에서 맞힌 개수 */
  score?: number;
  /** 친구 대신 본 결과. 보관함에 넣지 않는다. */
  friend?: boolean;
}

export const readOutcome = (slug: string): string | null => read(outcomeKey(slug));

export function parseOutcome(raw: string | null): Outcome | null {
  const value = parse(raw) as Partial<Outcome> | null;
  if (typeof value?.key !== "string") return null;
  const reason = value.reason;
  const complete = typeof reason?.question === "string" && typeof reason.choice === "string";
  return {
    key: value.key,
    ...(complete && { reason }),
    ...(Number.isInteger(value.score) && { score: value.score }),
    ...(value.friend === true && { friend: true }),
  };
}

/** 보관함은 건드리지 않고 이 탭의 결과만 바꾼다. */
export const setOutcome = (slug: string, outcome: Outcome): void => write(outcomeKey(slug), JSON.stringify(outcome));

/** 콘텐츠를 끝냈을 때 부른다. 보관함에는 결과 key와 날짜, 맞힌 개수만 남는다. */
export function saveOutcome(slug: string, outcome: Outcome): void {
  setOutcome(slug, outcome);
  addSaved({ slug, key: outcome.key, score: outcome.score });
}

/** 이 기기에서 나온 결과 */
export interface OwnResult extends Outcome {
  /** 이 탭이 아니라 보관함에서 찾았으면 나온 날(YYYY-MM-DD) */
  savedOn?: string;
}

/**
 * 결과 화면이 내 것인지 정한다. 새 탭으로 열어도 보관함에 있으면 내 결과다. 아니면 null이고 링크로 온 남의 결과다.
 * 보관함에서 열었다고 이 탭의 결과(readOutcome)를 바꾸지 않는다. 다시 푸는 중에 바꾸면 완료가 세어지지 않는다.
 * @param outcome readOutcome의 값
 * @param saved readSaved의 값
 */
export function ownResult(slug: string, key: string, outcome: string | null, saved: string | null): OwnResult | null {
  const current = parseOutcome(outcome);
  if (current?.key === key) return current;
  const entry = parseSaved(saved).find((entry) => entry.slug === slug && entry.key === key);
  return entry ? { key, savedOn: entry.date, ...(entry.score !== undefined && { score: entry.score }) } : null;
}

export const clearOutcome = (slug: string): void => write(outcomeKey(slug), null);

/** 결과 화면의 아래 종이에 붙이는 표시. 누구의 결과인지 정해질 때까지 종이를 숨긴다. */
export const WAIT_ATTRIBUTE = "data-wait";

/**
 * 결과 화면을 새로 고칠 때, 그리기 전에 도는 인라인 스크립트. 이 스크립트를 품은 요소(아래 종이)에 WAIT_ATTRIBUTE를 붙인다.
 * 서버는 누구의 결과인지 몰라 링크로 온 사람의 버튼을 그려 두는데, 이 기기에서 나온 결과면 그것이 잠깐 보였다가 바뀌며
 * 쪽지가 커지고 종이가 밀린다. 그래서 내 결과일 수 있으면 React가 정할 때까지 종이를 숨긴다.
 * ownResult보다 넓게 잡는다(?n=이 다른 링크도 숨긴다). 그런 사람은 링크로 온 사람의 버튼을 조금 늦게 볼 뿐이다.
 */
export function ownScript(slug: string, key: string): string {
  const [s, k, outcome, saved, attribute] = [slug, key, outcomeKey(slug), SAVED_KEY, WAIT_ATTRIBUTE].map((value) => JSON.stringify(value).replace(/</g, "\\u003c"));
  return (
    `(function(){try{var o=JSON.parse(sessionStorage.getItem(${outcome})||"null"),v=JSON.parse(localStorage.getItem(${saved})||"[]");` +
    `if((o&&o.key===${k})||(Array.isArray(v)&&v.some(function(e){return e&&e.slug===${s}&&e.key===${k}})))` +
    `document.currentScript.parentElement.setAttribute(${attribute},"")}catch(e){}})()`
  );
}
