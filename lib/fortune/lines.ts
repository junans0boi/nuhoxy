/**
 * 돈, 일, 연애가 각각 몇 번째 글이었는지와 친구 생일이었는지를 이 탭에만 둔다. 생년월일은 남기지 않는다.
 * 총운마다 따로 두어, 친구 생일을 본 뒤 뒤로 가도 앞의 운세가 그대로 보인다.
 */
import { parseAnswers, parseOutcome, readAnswers, readOutcome, saveAnswers, setOutcome } from "../play/store.ts";
import type { FortuneCounts, FortuneDraw } from "./draw.ts";

export type LineCounts = Omit<FortuneCounts, "total">;
export type FortuneLines = LineCounts & {
  /** 친구 생일로 봤다 */
  friend: boolean;
};

const storeKey = (slug: string, resultKey: string) => `${slug}:${resultKey}`;

export const saveLines = (slug: string, resultKey: string, { money, work, love }: FortuneDraw, friend = false): void =>
  saveAnswers(storeKey(slug, resultKey), [money, work, love, friend ? 1 : 0]);

/** useSyncExternalStore용 raw 값 */
export const readLines = (slug: string, resultKey: string): string | null => readAnswers(storeKey(slug, resultKey));

/** 없거나, 깨졌거나, 지금 콘텐츠와 맞지 않으면 null */
export function parseLines(raw: string | null, counts: LineCounts): FortuneLines | null {
  const saved = parseAnswers(raw, [counts.money, counts.work, counts.love, 2]);
  if (saved.length < 4) return null;
  const [money, work, love, friend] = saved;
  return { money, work, love, friend: friend === 1 };
}

/** 이 탭에서 생일을 넣어 나온 총운이면 이 탭의 결과로 표시한다. 보관함에는 생일을 넣을 때 넣는다. */
export function claimLines(slug: string, resultKey: string): void {
  const lines = parseLines(readLines(slug, resultKey), { money: Infinity, work: Infinity, love: Infinity });
  if (!lines) return;
  const current = parseOutcome(readOutcome(slug));
  if (current?.key === resultKey && Boolean(current.friend) === lines.friend) return;
  setOutcome(slug, { key: resultKey, ...(lines.friend && { friend: true }) });
}
