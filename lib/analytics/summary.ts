/** 집계를 사람이 읽을 표로 바꾼다. scripts/stats.ts가 쓴다. */
import { kstDate } from "../time.ts";
import type { EventName } from "./events.ts";

interface Count {
  event: string;
  count: number;
}

/** 콘텐츠별 표에 넣지 않고 따로 보는 이벤트 */
type SeparateEvent = "spicy_open" | "spicy_save" | "spicy_share" | "banner_click";

const COLUMNS: Record<Exclude<EventName, SeparateEvent>, string> = {
  daily_visit: "접속자",
  return_visit: "다시 온",
  pageview: "방문",
  start: "시작",
  complete: "완료",
  save: "저장",
  share: "공유",
  friend_visit: "친구 방문",
  friend_start: "친구 시작",
  vs_view: "대결 봄",
  vs_complete: "대결 끝",
};

const percent = (part: number, whole: number): string => (whole === 0 ? "-" : `${Math.round((part / whole) * 100)}%`);

const summer = (rows: readonly Count[]) => (event: EventName) =>
  rows.reduce((total, row) => (row.event === event ? total + row.count : total), 0);

/** 이벤트별 합과 비율 한 줄 */
function line(rows: readonly Count[]): Record<string, string | number> {
  const sum = summer(rows);
  const counts = Object.fromEntries(Object.entries(COLUMNS).map(([event, name]) => [name, sum(event as EventName)]));
  return {
    ...counts,
    "다시 온÷접속자": percent(sum("return_visit"), sum("daily_visit")),
    "완료÷시작": percent(sum("complete"), sum("start")),
    "저장+공유÷완료": percent(sum("save") + sum("share"), sum("complete")),
    "친구 시작÷완료": percent(sum("friend_start"), sum("complete")),
    "대결 끝÷대결 봄": percent(sum("vs_complete"), sum("vs_view")),
  };
}

/** 이름이 같은 행을 묶는다. 시작이 많은 것부터, 끝에 합계 */
export function summarize<T extends Count>(rows: readonly T[], nameOf: (row: T) => string): Record<string, Record<string, string | number>> {
  const groups = Map.groupBy(rows, nameOf);
  const lines = [...groups].map(([name, group]) => [name, line(group)] as const);
  lines.sort(([, a], [, b]) => Number(b["시작"]) - Number(a["시작"]) || Number(b["방문"]) - Number(a["방문"]));
  return Object.fromEntries([...lines, ["합계", line(rows)]]);
}

/**
 * 매운맛 칸. 매운맛을 한 번이라도 연 콘텐츠만, 연 횟수가 많은 것부터, 끝에 합계.
 * 저장과 공유는 매운맛을 고른 채 한 것(spicy_save, spicy_share)과 나머지(순한맛)로 나눠, 매운맛이 퍼지는 데 도움이 되는지 본다.
 */
export function summarizeSpicy<T extends Count>(rows: readonly T[], nameOf: (row: T) => string): Record<string, Record<string, string | number>> {
  const spicyLine = (group: readonly Count[]) => {
    const sum = summer(group);
    const hot = sum("spicy_save") + sum("spicy_share");
    const all = sum("save") + sum("share");
    return {
      [COLUMNS.complete]: sum("complete"),
      "매운맛 연": sum("spicy_open"),
      "매운맛 저장": sum("spicy_save"),
      "매운맛 공유": sum("spicy_share"),
      "순한맛 저장+공유": all - hot,
      "매운맛 연÷완료": percent(sum("spicy_open"), sum("complete")),
      "매운맛 저장+공유÷연": percent(hot, sum("spicy_open")),
    };
  };
  const groups = [...Map.groupBy(rows, nameOf)].filter(([, group]) => summer(group)("spicy_open") > 0);
  const lines = groups.map(([name, group]) => [name, spicyLine(group)] as const);
  lines.sort(([, a], [, b]) => b["매운맛 연"] - a["매운맛 연"]);
  return lines.length === 0 ? {} : Object.fromEntries([...lines, ["합계", spicyLine(groups.flatMap(([, group]) => group))]]);
}

/** now(KST)까지 count일의 날짜. 오래된 날부터 */
export function lastDays(count: number, now = new Date()): string[] {
  const DAY_MS = 24 * 60 * 60 * 1000;
  return Array.from({ length: count }, (_, index) => kstDate(new Date(now.getTime() - (count - 1 - index) * DAY_MS)));
}

/** 날짜마다 접속자, 다시 온, 다시 온÷접속자, 방문, 완료. 집계가 없는 날은 0 */
export function byDay(rows: readonly (Count & { day: string })[], days: readonly string[]): Record<string, Record<string, string | number>> {
  const sum = (day: string, event: EventName) =>
    rows.reduce((total, row) => (row.day === day && row.event === event ? total + row.count : total), 0);
  return Object.fromEntries(
    days.map((day) => [
      day,
      {
        [COLUMNS.daily_visit]: sum(day, "daily_visit"),
        [COLUMNS.return_visit]: sum(day, "return_visit"),
        "다시 온÷접속자": percent(sum(day, "return_visit"), sum(day, "daily_visit")),
        [COLUMNS.pageview]: sum(day, "pageview"),
        [COLUMNS.complete]: sum(day, "complete"),
      },
    ]),
  );
}

/**
 * 알림판 칸. 포스터(id)마다 누른 횟수와 홈 방문 가운데 몇 번 눌렀는지, 많은 것부터, 끝에 합계.
 * 누른 적이 없으면 빈 표
 */
export function summarizeBanners(rows: readonly (Count & { slug: string })[]): Record<string, Record<string, string | number>> {
  const homeViews = rows.reduce((total, row) => (row.slug === "home" && row.event === "pageview" ? total + row.count : total), 0);
  const clicks = new Map<string, number>();
  for (const row of rows) if (row.event === "banner_click") clicks.set(row.slug, (clicks.get(row.slug) ?? 0) + row.count);
  if (clicks.size === 0) return {};
  const lineOf = (count: number) => ({ 누름: count, "누름÷홈 방문": percent(count, homeViews) });
  const lines = [...clicks].sort(([, a], [, b]) => b - a).map(([id, count]) => [id, lineOf(count)] as const);
  return Object.fromEntries([...lines, ["합계", lineOf([...clicks.values()].reduce((a, b) => a + b, 0))]]);
}
