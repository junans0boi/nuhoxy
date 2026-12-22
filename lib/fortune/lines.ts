/**
 * 돈, 일, 연애가 각각 몇 번째 글이었는지와 친구 생일이었는지를 이 탭에만 둔다. 생년월일은 남기지 않는다.
 * 총운마다 따로 두어, 친구 생일을 본 뒤 뒤로 가도 앞의 운세가 그대로 보인다.
 * 친구의 총운이 나와 같으면 한 화면을 나눠 쓴다. 내 것은 한 벌 더 두었다가 showMine으로 되돌린다.
 */
import { clearAnswers, parseAnswers, parseOutcome, readAnswers, readOutcome, saveAnswers, setOutcome } from "../play/store.ts";
import type { FortuneCounts, FortuneDraw } from "./draw.ts";

export type LineCounts = Omit<FortuneCounts, "total">;
/** 글이 몇 개인지 몰라도 될 때 */
const ANY: LineCounts = { money: Infinity, work: Infinity, love: Infinity };
export type FortuneLines = LineCounts & {
  /** 친구 생일로 봤다 */
  friend: boolean;
};

const storeKey = (slug: string, resultKey: string) => `${slug}:${resultKey}`;
const mineKey = (slug: string, resultKey: string) => `${storeKey(slug, resultKey)}:mine`;

export function saveLines(slug: string, resultKey: string, { money, work, love }: FortuneDraw, friend = false): void {
  const lines = [money, work, love, friend ? 1 : 0];
  saveAnswers(storeKey(slug, resultKey), lines);
  if (!friend) saveAnswers(mineKey(slug, resultKey), lines);
}

/** 총운이 같은 친구의 운세를 보던 화면을 내 운세로 되돌린다. 이 탭에 내 돈, 일, 연애가 없으면 총운만 남는다. */
export function showMine(slug: string, resultKey: string): void {
  if (!parseLines(readLines(slug, resultKey), ANY)?.friend) return;
  const mine = parseAnswers(readAnswers(mineKey(slug, resultKey)), [Infinity, Infinity, Infinity, 1]);
  if (mine.length === 4) saveAnswers(storeKey(slug, resultKey), mine);
  else clearAnswers(storeKey(slug, resultKey));
  setOutcome(slug, { key: resultKey });
}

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
  const lines = parseLines(readLines(slug, resultKey), ANY);
  if (!lines) return;
  const current = parseOutcome(readOutcome(slug));
  if (current?.key === resultKey && Boolean(current.friend) === lines.friend) return;
  setOutcome(slug, { key: resultKey, ...(lines.friend && { friend: true }) });
}
