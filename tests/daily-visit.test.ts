import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { firstToday } from "../lib/analytics/daily.ts";
import { parseHit } from "../lib/analytics/events.ts";
import { byDay, lastDays } from "../lib/analytics/summary.ts";
import { openDb } from "../lib/server/db.ts";
import { readMetrics, recordHit } from "../lib/server/metrics.ts";

const markIn = (values: Map<string, string>) => ({
  read: () => values.get("day") ?? null,
  write: (day: string) => void values.set("day", day),
});

test("같은 날 두 번 열면 한 번만, 날짜가 바뀌면 다시", () => {
  const mark = markIn(new Map());
  assert.ok(firstToday(mark, new Date("2026-12-23T01:00:00Z")));
  assert.ok(!firstToday(mark, new Date("2026-12-23T09:00:00Z")));
  assert.ok(firstToday(mark, new Date("2026-12-24T01:00:00Z")));
});

test("한국 시간 자정(UTC 15:00)에 날짜가 바뀐다", () => {
  const mark = markIn(new Map());
  assert.ok(firstToday(mark, new Date("2026-12-23T00:00:00Z")), "UTC로는 23일, 한국은 23일 9시");
  assert.ok(!firstToday(mark, new Date("2026-12-23T14:59:59Z")), "한국 23일 23:59:59");
  assert.ok(firstToday(mark, new Date("2026-12-23T15:00:00Z")), "한국 24일 0시");
  assert.ok(!firstToday(mark, new Date("2026-12-24T14:59:59Z")));
});

const ROOT = new URL("..", import.meta.url);

/** 새 문서 하나를 연 것처럼 다른 프로세스에서 trackDailyVisit을 부르고 보낸 본문을 받는다. */
function openDocument({ day, blocked, opens, path }: { day: string | null; blocked: boolean; opens: number; path: string }) {
  const code = `
    const values = new Map(${JSON.stringify(day === null ? [] : [["visit:day", day]])});
    const guard = () => { if (${blocked}) throw new Error("막힘"); };
    const storage = {
      getItem: (k) => (guard(), values.get(k) ?? null),
      setItem: (k, v) => (guard(), values.set(k, v)),
      removeItem: (k) => (guard(), values.delete(k)),
    };
    const sent = [];
    Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
    Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Mozilla/5.0" }, configurable: true });
    globalThis.window = { location: { pathname: ${JSON.stringify(path)}, host: "example.test" } };
    globalThis.document = { referrer: "" };
    globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response(null, { status: 204 }); };
    const { trackDailyVisit } = await import(${JSON.stringify(new URL("lib/analytics/track.ts", ROOT).href)});
    for (let i = 0; i < ${opens}; i += 1) trackDailyVisit(new Date("2026-12-23T03:00:00Z"));
    console.log(JSON.stringify({ sent, day: values.get("visit:day") ?? null }));
  `;
  const out = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], {
    cwd: fileURLToPath(ROOT),
    encoding: "utf8",
  });
  return JSON.parse(out) as { sent: Record<string, unknown>[]; day: string | null };
}

test("브라우저에서: 오늘 날짜 하나만 적고, 본문은 다른 이벤트와 같은 모양", () => {
  const first = openDocument({ day: null, blocked: false, opens: 3, path: "/t/dopamine/play" });
  assert.deepEqual(first.sent, [{ event: "daily_visit", slug: "dopamine", source: "direct" }], "화면을 옮겨도 한 번");
  assert.equal(first.day, "2026-12-23");
  assert.deepEqual(openDocument({ day: "2026-12-23", blocked: false, opens: 1, path: "/" }).sent, [], "새로 고침");
  assert.equal(openDocument({ day: "2026-12-22", blocked: false, opens: 1, path: "/" }).sent.length, 1, "다음 날");
});

test("저장소가 막혀도 오류 없이, 문서를 열 때마다 한 번씩 센다", () => {
  for (let open = 0; open < 2; open += 1) {
    const { sent } = openDocument({ day: null, blocked: true, opens: 2, path: "/" });
    assert.deepEqual(sent, [{ event: "daily_visit", slug: "home", source: "direct" }]);
  }
});

test("서버는 daily_visit을 받아 합계만 늘리고, 모르는 이벤트는 받지 않는다", () => {
  const hit = parseHit({ event: "daily_visit", slug: "home", source: "kakao" });
  assert.deepEqual(hit, { event: "daily_visit", slug: "home", source: "kakao" });
  assert.equal(parseHit({ event: "daily_visitor", slug: "home", source: "kakao" }), null);
  assert.equal(parseHit({ event: "visit", slug: "home", source: "kakao" }), null);

  const db = openDb(":memory:");
  recordHit(db, hit!, new Date("2026-12-23T14:59:59Z"));
  recordHit(db, hit!, new Date("2026-12-23T03:00:00Z"));
  recordHit(db, hit!, new Date("2026-12-23T15:00:00Z"));
  assert.deepEqual(readMetrics(db), [
    { day: "2026-12-23", event: "daily_visit", slug: "home", source: "kakao", count: 2 },
    { day: "2026-12-24", event: "daily_visit", slug: "home", source: "kakao", count: 1 },
  ]);
});

test("날짜별 표: 최근 며칠을 오래된 날부터, 없는 날은 0", () => {
  assert.deepEqual(lastDays(3, new Date("2026-12-23T15:00:00Z")), ["2026-12-22", "2026-12-23", "2026-12-24"]);
  const row = (day: string, event: string, count: number) => ({ day, event, slug: "home", source: "direct", count });
  const table = byDay(
    [row("2026-12-22", "daily_visit", 3), row("2026-12-22", "pageview", 9), row("2026-12-22", "pageview", 1), row("2026-12-24", "complete", 2), row("2026-12-20", "daily_visit", 7)],
    ["2026-12-22", "2026-12-23", "2026-12-24"],
  );
  assert.deepEqual(table, {
    "2026-12-22": { 접속자: 3, 방문: 10, 완료: 0 },
    "2026-12-23": { 접속자: 0, 방문: 0, 완료: 0 },
    "2026-12-24": { 접속자: 0, 방문: 0, 완료: 2 },
  });
});
