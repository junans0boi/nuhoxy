/**
 * 홈과 "이것도 해 보기"의 칸 판을 짜는 규칙. 순서, 칸 크기, 색 배치를 정하고 그리지는 않는다.
 * 판은 모바일 2열, PC 4열이고 콘텐츠가 몇 개든 빈칸 없이 끝난다.
 */
import { SCHEDULE } from "../../content/schedule.ts";
import { DAY, dayStart, publishTime, type Schedule } from "../content/publish.ts";
import type { ColorKey, Item } from "../content/types.ts";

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
 * 홈 칸의 제목 앞에 붙는 딱지. 콘텐츠 파일에 적지 않고 공개 순서(content/schedule.ts)에서 계산한다.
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
 * 홈의 순서. 색을 보기 전의 순서이고, 화면에 놓이는 순서는 homeBoard가 정한다.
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

/** 칸 크기 [가로, 세로]. 모바일에서는 세로를 쓰지 않는다. */
export type TileSize = "one" | "wide" | "big" | "full";
const MOBILE: Record<TileSize, readonly [number, number]> = { one: [1, 1], wide: [2, 1], big: [2, 1], full: [2, 1] };
const DESKTOP: Record<TileSize, readonly [number, number]> = { one: [1, 1], wide: [2, 1], big: [2, 2], full: [4, 1] };

/**
 * 콘텐츠 수에 맞는 칸 크기. 첫 칸은 늘 넓고, 짝수면 마지막 칸도 넓다. 그러면 모바일 2열이 꽉 찬다.
 * PC 4열은 나머지가 0이나 1일 때 첫 칸을 두 줄 높이로 키우면 꽉 찬다.
 */
export function boardSizes(count: number): TileSize[] {
  if (count === 1) return ["full"];
  return Array.from({ length: count }, (_, i) => {
    if (i === 0) return count % 4 < 2 ? "big" : "wide";
    return i === count - 1 && count % 2 === 0 ? "wide" : "one";
  });
}

/** 화면에 놓이는 자리. CSS grid의 자동 배치와 같은 순서로 채운다. 줄마다 칸 번호가 들어 있고 빈 자리는 undefined */
function placeTiles(sizes: readonly TileSize[], columns: number, spans: typeof MOBILE): (number | undefined)[][] {
  const rows: (number | undefined)[][] = [];
  const row = (y: number) => (rows[y] ??= Array<number | undefined>(columns).fill(undefined));
  let [x, y] = [0, 0];
  sizes.forEach((size, i) => {
    const [width, height] = spans[size];
    while (x + width > columns || row(y).slice(x, x + width).some((cell) => cell !== undefined)) {
      if (++x >= columns) [x, y] = [0, y + 1];
    }
    for (let h = 0; h < height; h++) row(y + h).fill(i, x, x + width);
  });
  return rows;
}

export const placeMobile = (sizes: readonly TileSize[]) => placeTiles(sizes, 2, MOBILE);
export const placeDesktop = (sizes: readonly TileSize[]) => placeTiles(sizes, 4, DESKTOP);

/** 모바일이나 PC에서 변이 맞닿는 칸의 짝 */
export function touchingPairs(sizes: readonly TileSize[]): [number, number][] {
  const pairs: [number, number][] = [];
  for (const rows of [placeMobile(sizes), placeDesktop(sizes)]) {
    rows.forEach((row, y) =>
      row.forEach((cell, x) => {
        for (const other of [row[x + 1], rows[y + 1]?.[x]]) {
          if (cell !== undefined && other !== undefined && cell !== other) pairs.push([cell, other]);
        }
      }),
    );
  }
  return pairs;
}

/** 찾아보는 횟수의 한도. 같은 색이 너무 많아 답이 없을 때 멈춘다. */
const SEARCH_LIMIT = 5000;

/**
 * 앞에서부터 순서를 되도록 지키면서, 맞닿은 칸끼리 색이 같지 않게 sizes만큼 고른다.
 * 앞의 fixed칸은 색이 겹쳐도 바꾸지 않는다. 같은 색이 너무 많아 방법이 없으면 순서대로 둔다.
 */
export function spreadColors<T extends { color: ColorKey }>(items: readonly T[], sizes: readonly TileSize[], fixed = 1): T[] {
  const touching = sizes.map((): number[] => []);
  for (const [a, b] of touchingPairs(sizes)) touching[Math.max(a, b)].push(Math.min(a, b));

  const picked: T[] = [];
  let steps = 0;
  function fill(rest: readonly T[]): boolean {
    const i = picked.length;
    if (i === sizes.length) return true;
    if (++steps > SEARCH_LIMIT) return false;
    const tried = new Set(i < fixed ? [] : touching[i].map((j) => picked[j].color));
    for (const item of i < fixed ? rest.slice(0, 1) : rest) {
      if (tried.has(item.color)) continue;
      tried.add(item.color);
      picked.push(item);
      if (fill(rest.filter((other) => other !== item))) return true;
      picked.pop();
    }
    return false;
  }
  return fill(items) ? picked : items.slice(0, sizes.length);
}

export interface HomeBoard<T> {
  items: T[];
  sizes: TileSize[];
}

/**
 * 홈에 실제로 놓이는 순서와 칸 크기. homeOrder의 순서에서 맨 위 고정은 1번째, 가장 최근에 열린 편은 그 바로 다음
 * (고정이 없으면 1번째)에 두고 움직이지 않는다. 나머지만 같은 색이 맞닿지 않게 자리를 바꾼다.
 */
export function homeBoard<T extends Pick<Item, "slug" | "publishAt" | "color">>(items: readonly T[], now = Date.now(), schedule: Schedule = SCHEDULE): HomeBoard<T> {
  const ordered = homeOrder(items, now, schedule);
  const sizes = boardSizes(ordered.length);
  const pinned = ordered.length > 0 && ordered[0].slug === pinnedSlug(now, schedule.pins) && (publishTime(ordered[0], schedule) ?? -Infinity) <= now;
  return { items: spreadColors(ordered, sizes, pinned ? 2 : 1), sizes };
}
