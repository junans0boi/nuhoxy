/**
 * 홈의 사건 파일함과 "이 사건도 조사해 봐"의 규칙. 순서, 딱지, 새 사건을 정하고 그리지는 않는다.
 */
import { SCHEDULE } from "../../content/schedule.ts";
import { caseNumber } from "../content/case-number.ts";
import { DAY, dayStart, publishTime, type Schedule } from "../content/publish.ts";
import type { Item } from "../content/types.ts";

/** 지금 걸린 고정 기간. 기간은 한국 날짜로 시작일 0시부터 끝나는 날 자정까지다. */
function activePin(now: number, pins: Schedule["pins"]): Schedule["pins"][number] | undefined {
  // 날짜가 틀린 기간은 NaN과의 비교가 늘 거짓이라 걸리지 않는다(검사에서 오류로 잡는다).
  const start = (day: string) => dayStart(day) ?? NaN;
  return pins.find(({ from, to }) => start(from) <= now && now < start(to) + DAY);
}

/** 지금 홈 맨 위에 고정하는 편. 고정 기간이 아니면 undefined */
export function pinnedSlug(now: number, pins: Schedule["pins"] = SCHEDULE.pins): string | undefined {
  return activePin(now, pins)?.slug;
}

export interface TimeBadge {
  kind: "season" | "new";
  text: string;
}

/** "새로 나옴"을 붙여 두는 기간 */
export const NEW_FOR = 7 * DAY;

/**
 * 사건 카드에 붙는 딱지. 콘텐츠 파일에 적지 않고 공개 순서(content/schedule.ts)에서 계산한다.
 * - 철: 맨 위 고정 기간이면 "1월 10일까지"처럼 고정이 끝나는 날
 * - 새로 나옴: 공개하고 7일 안. 첫 공개일에 함께 연 편은 모두 같은 날 열려 무엇이 새것인지 알려 주지 못하므로 붙이지 않는다.
 * 아직 안 열린 편(미리보기에서만 보인다)에는 아무것도 붙이지 않는다.
 */
export function timeBadges(item: Pick<Item, "slug" | "publishAt">, now = Date.now(), schedule: Schedule = SCHEDULE): TimeBadge[] {
  const time = publishTime(item, schedule) ?? -Infinity;
  if (time > now) return [];
  const badges: TimeBadge[] = [];
  const pin = activePin(now, schedule.pins);
  if (pin?.slug === item.slug) {
    const [, month, day] = pin.to.split("-").map(Number);
    badges.push({ kind: "season", text: `${month}월 ${day}일까지` });
  }
  const opening = dayStart(schedule.firstDay) ?? -Infinity;
  if (time > opening && now - time < NEW_FOR) badges.push({ kind: "new", text: "새로 나옴" });
  return badges;
}

/**
 * 홈의 순서.
 * 고정 기간이면 그 편이 맨 위고, 그사이 새 편이 열려도 밀리지 않는다.
 * 나머지는 최근에 공개한 것부터, 같은 때 열린 것끼리는 schedule의 첫 묶음 순서, 그다음 이름순이다.
 * 아직 안 열린 것은 미리보기에서만 보이고, 지금 홈이 어떤 모습인지 가리지 않게 맨 뒤에 곧 열릴 순서로 둔다.
 */
export function homeOrder<T extends Pick<Item, "slug" | "publishAt">>(
  items: readonly T[],
  now = Date.now(),
  schedule: Schedule = SCHEDULE,
): T[] {
  const time = (item: T) => publishTime(item, schedule) ?? -Infinity;
  const rank = (item: T) => (schedule.first.includes(item.slug) ? schedule.first.indexOf(item.slug) : schedule.first.length);
  const pinned = pinnedSlug(now, schedule.pins);
  const top = (item: T) => item.slug === pinned && time(item) <= now;
  return items.toSorted((a, b) => {
    if (top(a) !== top(b)) return top(a) ? -1 : 1;
    const [x, y] = [time(a), time(b)];
    if (x > now !== y > now) return x > now ? 1 : -1;
    if (x !== y) return (x > now ? x > y : x < y) ? 1 : -1;
    return rank(a) - rank(b) || a.slug.localeCompare(b.slug);
  });
}

/**
 * 가장 최근에 열린 편. 홈 맨 위 "새 사건" 자리에 놓인다. 함께 열린 편끼리는 사건 번호가 가장 큰(공개 순서에서 가장 뒤의) 것이다.
 * 아직 안 열린 편과 공개 시각이 없는 편은 고르지 않는다. fresh는 공개하고 NEW_FOR 안인지
 */
export function newestCase<T extends Pick<Item, "slug" | "publishAt">>(
  items: readonly T[],
  now = Date.now(),
  schedule: Schedule = SCHEDULE,
): { item: T; time: number; fresh: boolean } | undefined {
  let newest: { item: T; time: number; number: number } | undefined;
  for (const item of items) {
    const time = publishTime(item, schedule) ?? -Infinity;
    if (time > now || time === -Infinity) continue;
    const number = caseNumber(item.slug, schedule) ?? 0;
    if (!newest || time > newest.time || (time === newest.time && number > newest.number)) newest = { item, time, number };
  }
  return newest && { item: newest.item, time: newest.time, fresh: now - newest.time < NEW_FOR };
}
