/**
 * 공개 판정. 페이지는 빌드할 때 만들어지므로 빌드한 시각으로 정해진다(다시 빌드해야 열린다).
 */
import type { Item } from "./types.ts";

type Env = Record<string, string | undefined>;
type Publishable = Pick<Item, "slug" | "publishAt" | "review">;

// 시간대가 없으면 서버 설정에 따라 시각이 달라지므로 받지 않는다.
const ISO_WITH_ZONE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;
const DATE = /^\d{4}-\d\d-\d\d$/;

/** 없는 날짜(2월 30일)는 거른다. */
export const isReviewDate = (value: string): boolean =>
  DATE.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** 공개 시각(ms). 비어 있으면 바로 공개라 -Infinity, 형식이 틀리면 null */
export function publishTime(publishAt: string | undefined): number | null {
  if (publishAt === undefined) return -Infinity;
  const time = ISO_WITH_ZONE.test(publishAt) ? Date.parse(publishAt) : NaN;
  return Number.isNaN(time) ? null : time;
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

/** 승인됐고(review) 공개 시각(publishAt)이 지났는가 */
export function isPublished(item: Publishable, now: number): boolean {
  const time = publishTime(item.publishAt);
  if (time === null) throw new Error(`${item.slug}: publishAt 형식이 틀렸습니다("${item.publishAt}")`);
  return Boolean(item.review) && time <= now;
}

/** 보여 줄 콘텐츠. 새로 공개한 것이 앞에 온다. 공개 시각이 같으면 slug 순서 */
export function visibleItems<T extends Publishable>(items: readonly T[], now: number, preview: boolean): T[] {
  return items
    .filter((item) => preview || isPublished(item, now))
    .sort((a, b) => {
      const [x, y] = [publishTime(a.publishAt) ?? 0, publishTime(b.publishAt) ?? 0];
      return x === y ? a.slug.localeCompare(b.slug) : y > x ? 1 : -1;
    });
}
