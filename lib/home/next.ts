/**
 * 홈의 "곧 열리는 사건" 목록. 승인됐지만 아직 홈에 열리지 않은 편(홈에서 잠근 편도)을 여는 순서대로 보인다.
 * 승인 전인 편은 예고하지 않는다(열린다는 약속을 할 수 없으니까).
 */
import { SCHEDULE } from "../../content/schedule.ts";
import { homeTime, HOUR, openingRank, type Schedule } from "../content/publish.ts";
import type { Item } from "../content/types.ts";

export interface NextUp<T> {
  item: T;
  time: number;
}

/** 승인됐고 아직 열리지 않은 편을 여는 순서대로. 같은 시각이면 schedule에 적은 순서, 그다음 slug 순 */
export function upcoming<T extends Pick<Item, "slug" | "publishAt" | "review">>(
  items: readonly T[],
  now: number,
  schedule: Schedule = SCHEDULE,
): NextUp<T>[] {
  const list: NextUp<T>[] = [];
  for (const item of items) {
    if (!item.review) continue;
    const time = homeTime(item, schedule);
    if (time !== null && time > now) list.push({ item, time });
  }
  const rank = ({ item }: NextUp<T>) => openingRank(item.slug, schedule);
  return list.sort((a, b) => a.time - b.time || (rank(a) === rank(b) ? (a.item.slug < b.item.slug ? -1 : 1) : rank(a) < rank(b) ? -1 : 1));
}

/** 홈에 예고할 편. 적어도 least편이고, 가장 먼저 열릴 날의 편은 그보다 많아도 모두 든다. together는 그날 함께 열리는 수 */
export function teaser<T>(list: readonly NextUp<T>[], least: number): { shown: NextUp<T>[]; together: number; more: number } {
  const together = list.filter(({ time }) => time === list[0].time).length;
  const shown = list.slice(0, Math.max(least, together));
  return { shown, together, more: list.length - shown.length };
}

/** 가장 먼저 열리는 편 */
export function nextUp<T extends Pick<Item, "slug" | "publishAt" | "review">>(
  items: readonly T[],
  now: number,
  schedule: Schedule = SCHEDULE,
): NextUp<T> | undefined {
  return upcoming(items, now, schedule)[0];
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 때를 한국 시간으로 나눠 적은 것. clock은 "저녁 6시", 0시는 "0시", 정각이 아니면 분까지 */
export function whenParts(time: number): { month: number; day: number; weekday: string; clock: string } {
  const kst = new Date(time + 9 * HOUR);
  const [hour, minute] = [kst.getUTCHours(), kst.getUTCMinutes()];
  const part = hour === 0 ? "0시" : hour < 12 ? `오전 ${hour}시` : hour === 12 ? "낮 12시" : hour < 18 ? `오후 ${hour - 12}시` : `저녁 ${hour - 12}시`;
  return {
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    weekday: WEEKDAYS[kst.getUTCDay()],
    clock: `${part}${minute ? ` ${minute}분` : ""}`,
  };
}

/** "12월 30일(수) 저녁 6시" */
export function whenLabel(time: number): string {
  const { month, day, weekday, clock } = whenParts(time);
  return `${month}월 ${day}일(${weekday}) ${clock}`;
}
