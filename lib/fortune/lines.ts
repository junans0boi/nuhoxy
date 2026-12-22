/**
 * 돈, 일, 연애가 각각 몇 번째 글이었는지를 이 탭에만 둔다. 생년월일은 남기지 않는다.
 * 총운마다 따로 두어, 친구 생일을 본 뒤 뒤로 가도 앞의 운세가 그대로 보인다.
 */
import { parseAnswers, readAnswers, saveAnswers } from "../play/store.ts";
import type { FortuneCounts, FortuneDraw } from "./draw.ts";

export type LineCounts = Omit<FortuneCounts, "total">;

const storeKey = (slug: string, resultKey: string) => `${slug}:${resultKey}`;

export const saveLines = (slug: string, resultKey: string, { money, work, love }: FortuneDraw): void =>
  saveAnswers(storeKey(slug, resultKey), [money, work, love]);

/** useSyncExternalStore용 raw 값 */
export const readLines = (slug: string, resultKey: string): string | null => readAnswers(storeKey(slug, resultKey));

/** 없거나, 깨졌거나, 지금 콘텐츠와 맞지 않으면 null */
export function parseLines(raw: string | null, counts: LineCounts): LineCounts | null {
  const saved = parseAnswers(raw, [counts.money, counts.work, counts.love]);
  if (saved.length < 3) return null;
  const [money, work, love] = saved;
  return { money, work, love };
}
