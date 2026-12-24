/**
 * 공개 판정. 페이지는 빌드할 때 만들어지므로 빌드한 시각으로 정해진다(다시 빌드해야 열린다).
 * 때는 둘이다. publishTime은 주소가 열리는 때이고 sitemap과 보관함도 이것을 따른다.
 * homeTime은 홈의 목록에 나오는 때다. 홈에서 잠근 편(schedule의 locked)만 publishTime보다 늦다.
 */
import { SCHEDULE } from "../../content/schedule.ts";
import type { Item, Result, Spicy } from "./types.ts";

type Env = Record<string, string | undefined>;
type Timed = Pick<Item, "slug" | "publishAt">;
type Publishable = Timed & Pick<Item, "review">;

/** 공개 순서(content/schedule.ts). 칸마다의 뜻과 고치는 법은 그 파일에 있다. */
export interface Schedule {
  /** 첫 공개일(YYYY-MM-DD, 한국 날짜) */
  firstDay: string;
  /** 첫 공개일 0시에 함께 여는 편. 홈에서 같은 때 열린 편끼리의 순서이기도 하다. */
  first: readonly string[];
  /** 첫 공개일 뒤 7일마다 18시에 여는 편. null은 쉬는 주 */
  weekly: readonly (string | null)[];
  /** 홈에서만 잠근 편. opens(한국 날짜)의 18시에 slugs를 함께 다시 연다. 주소는 잠그지 않는다. */
  locked?: readonly { opens: string; slugs: readonly string[] }[];
  /** slug → 못 박은 공개 시각(시간대 포함 ISO) */
  fixed: Readonly<Record<string, string>>;
  /** 홈 맨 위 고정. from의 0시부터 to의 자정까지(한국 날짜) */
  pins: readonly { slug: string; from: string; to: string }[];
}

// 시간대가 없으면 서버 설정에 따라 시각이 달라지므로 받지 않는다.
const ISO_WITH_ZONE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;
const DATE = /^\d{4}-\d\d-\d\d$/;

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;
/** 주마다 여는 시각(한국 시간) */
const WEEKLY_HOUR = 18;

/** 없는 날짜(2월 30일)는 거른다. */
export const isDate = (value: string): boolean =>
  DATE.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** 시간대가 붙은 시각(ms). 형식이 틀리면 null */
export function parseTime(value: string): number | null {
  const time = ISO_WITH_ZONE.test(value) ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? null : time;
}

/** 한국 날짜의 0시(ms). 날짜가 틀리면 null. 한국은 서머타임이 없어 하루는 늘 24시간이다. */
export const dayStart = (day: string): number | null => (isDate(day) ? Date.parse(`${day}T00:00:00+09:00`) : null);

/** schedule이 정한 공개 시각(ms). 적혀 있지 않으면 undefined, 날짜가 틀리면 null */
function scheduledTime(slug: string, schedule: Schedule): number | null | undefined {
  if (Object.hasOwn(schedule.fixed, slug)) return parseTime(schedule.fixed[slug]);
  const week = schedule.weekly.indexOf(slug);
  if (week < 0 && !schedule.first.includes(slug)) return undefined;
  const first = dayStart(schedule.firstDay);
  if (first === null) return null;
  return week < 0 ? first : first + (week + 1) * 7 * DAY + WEEKLY_HOUR * HOUR;
}

/**
 * 공개 시각(ms). 콘텐츠 파일의 publishAt, schedule의 못 박은 날짜, schedule의 주 순서 가운데 먼저 있는 것.
 * 어디에도 없으면 바로 공개라 -Infinity, 형식이 틀리면 null
 */
export function publishTime(item: Timed, schedule: Schedule = SCHEDULE): number | null {
  if (item.publishAt !== undefined) return parseTime(item.publishAt);
  const time = scheduledTime(item.slug, schedule);
  return time === undefined ? -Infinity : time;
}

/** 홈에 나오는 시각(ms). 잠근 편이 아니면 공개 시각과 같다. 형식이 틀리면 null */
export function homeTime(item: Timed, schedule: Schedule = SCHEDULE): number | null {
  const time = publishTime(item, schedule);
  const lock = schedule.locked?.find(({ slugs }) => slugs.includes(item.slug));
  if (!lock || time === null) return time;
  const opens = dayStart(lock.opens);
  return opens === null ? null : Math.max(time, opens + WEEKLY_HOUR * HOUR);
}

/** 같은 때 열리는 편끼리의 순서. 잠근 묶음은 적은 순서, 나머지는 첫 묶음의 순서. 적히지 않은 편은 맨 뒤 */
export function openingRank(slug: string, schedule: Schedule = SCHEDULE): number {
  const locked = schedule.locked?.flatMap(({ slugs }) => slugs) ?? [];
  const order = locked.includes(slug) ? locked : schedule.first;
  return order.includes(slug) ? order.indexOf(slug) : Infinity;
}

/**
 * CONTENT_PREVIEW: 1이면 승인 전이거나 공개 전인 콘텐츠까지 보인다. 0이면 공개된 것만 보인다.
 * 비우면 개발 서버에서는 켜지고 운영 빌드에서는 꺼진다.
 */
export function isPreview(env: Env = process.env): boolean {
  const value = env.CONTENT_PREVIEW;
  if (!value) return env.NODE_ENV !== "production";
  if (value !== "0" && value !== "1") throw new Error("CONTENT_PREVIEW는 0이나 1이어야 합니다");
  return value === "1";
}

/** 승인됐고(review) 공개 시각이 지났는가 */
export function isPublished(item: Publishable, now: number, schedule: Schedule = SCHEDULE): boolean {
  const time = publishTime(item, schedule);
  if (time === null) {
    throw new Error(
      item.publishAt === undefined
        ? `${item.slug}: content/schedule.ts의 날짜 형식이 틀렸습니다`
        : `${item.slug}: publishAt 형식이 틀렸습니다("${item.publishAt}")`,
    );
  }
  return Boolean(item.review) && time <= now;
}

/** 홈의 목록에 보이는가. 공개됐고 홈에서 잠겨 있지 않다. */
export function isListed(item: Publishable, now: number, schedule: Schedule = SCHEDULE): boolean {
  if (!isPublished(item, now, schedule)) return false;
  const time = homeTime(item, schedule);
  if (time === null) throw new Error(`${item.slug}: content/schedule.ts의 LOCKED 날짜 형식이 틀렸습니다`);
  return time <= now;
}

/** 보여 줄 콘텐츠. 새로 공개한 것이 앞에 온다. 공개 시각이 같으면 slug 순서 */
export function visibleItems<T extends Publishable>(
  items: readonly T[],
  now: number,
  preview: boolean,
  schedule: Schedule = SCHEDULE,
): T[] {
  return items
    .filter((item) => preview || isPublished(item, now, schedule))
    .sort((a, b) => {
      const [x, y] = [publishTime(a, schedule) ?? 0, publishTime(b, schedule) ?? 0];
      return x === y ? a.slug.localeCompare(b.slug) : y > x ? 1 : -1;
    });
}

/**
 * 매운맛을 보여도 되는가. 편의 공개(review)와 따로, spicyReview로만 정한다.
 * 이미 공개된 편에 새로 쓴 매운맛이 승인 없이 나가지 않게 하려는 것이다. 미리보기에서는 승인 전에도 보인다.
 */
export function spicyVisible(item: Pick<Item, "spicyReview">, preview: boolean = isPreview()): boolean {
  return preview || Boolean(item.spicyReview);
}

/** 이 결과에서 보여 줄 매운맛. 없거나 아직 보이면 안 되면 undefined */
export function visibleSpicy(
  item: Pick<Item, "spicyReview">,
  result: Pick<Result, "spicy">,
  preview: boolean = isPreview(),
): Spicy | undefined {
  return result.spicy && spicyVisible(item, preview) ? result.spicy : undefined;
}
