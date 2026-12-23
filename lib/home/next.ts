/**
 * 홈 아래의 "다음 편" 예고. 승인됐지만 아직 공개 시각이 오지 않은 편 가운데 가장 먼저 열리는 것.
 * 승인 전인 편은 예고하지 않는다(열린다는 약속을 할 수 없으니까).
 */
import { SCHEDULE } from "../../content/schedule.ts";
import { HOUR, publishTime, type Schedule } from "../content/publish.ts";
import type { Item } from "../content/types.ts";

export interface NextUp<T> {
  item: T;
  time: number;
}

export function nextUp<T extends Pick<Item, "slug" | "publishAt" | "review">>(
  items: readonly T[],
  now: number,
  schedule: Schedule = SCHEDULE,
): NextUp<T> | undefined {
  let best: NextUp<T> | undefined;
  for (const item of items) {
    if (!item.review) continue;
    const time = publishTime(item, schedule);
    if (time === null || time <= now) continue;
    if (!best || time < best.time || (time === best.time && item.slug < best.item.slug)) best = { item, time };
  }
  return best;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "12월 30일(수) 저녁 6시". 한국 시간으로 적는다. 0시는 "0시", 정각이 아니면 분까지. */
export function whenLabel(time: number): string {
  const kst = new Date(time + 9 * HOUR);
  const [month, day, weekday] = [kst.getUTCMonth() + 1, kst.getUTCDate(), WEEKDAYS[kst.getUTCDay()]];
  const [hour, minute] = [kst.getUTCHours(), kst.getUTCMinutes()];
  const part = hour === 0 ? "0시" : hour < 12 ? `오전 ${hour}시` : hour === 12 ? "낮 12시" : hour < 18 ? `오후 ${hour - 12}시` : `저녁 ${hour - 12}시`;
  return `${month}월 ${day}일(${weekday}) ${part}${minute ? ` ${minute}분` : ""}`;
}
