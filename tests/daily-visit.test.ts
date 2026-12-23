import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { countVisit, firstToday } from "../lib/analytics/daily.ts";
import { parseHit } from "../lib/analytics/events.ts";
import { byDay, lastDays } from "../lib/analytics/summary.ts";
import { openDb } from "../lib/server/db.ts";
import { readMetrics, recordHit, visitorTotals } from "../lib/server/metrics.ts";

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

interface Opened {
  sent: Record<string, unknown>[];
  day: string | null;
  first: string | null;
}

/** 새 문서 하나를 연 것처럼 다른 프로세스에서 trackDailyVisit을 부르고 보낸 본문을 받는다. */
function openDocument({
  day,
  first = null,
  blocked,
  opens,
  path,
  at = "2026-12-23T03:00:00Z",
}: {
  day: string | null;
  first?: string | null;
  blocked: boolean;
  opens: number;
  path: string;
  at?: string;
}): Opened {
  const stored = [...(day === null ? [] : [["visit:day", day]]), ...(first === null ? [] : [["visit:first", first]])];
  const code = `
    const values = new Map(${JSON.stringify(stored)});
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
    for (let i = 0; i < ${opens}; i += 1) trackDailyVisit(new Date(${JSON.stringify(at)}));
    console.log(JSON.stringify({ sent, day: values.get("visit:day") ?? null, first: values.get("visit:first") ?? null }));
  `;
  const out = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], {
    cwd: fileURLToPath(ROOT),
    encoding: "utf8",
  });
  return JSON.parse(out) as Opened;
}

test("브라우저에서: 오늘 날짜 하나만 적고, 본문은 다른 이벤트와 같은 모양", () => {
  const first = openDocument({ day: null, blocked: false, opens: 3, path: "/t/dopamine/play" });
  assert.deepEqual(first.sent, [{ event: "daily_visit", slug: "dopamine", source: "direct" }], "화면을 옮겨도 한 번");
  assert.equal(first.day, "2026-12-23");
  assert.equal(first.first, "2026-12-23", "처음 온 날도 오늘로");
  assert.deepEqual(openDocument({ day: "2026-12-23", first: "2026-12-23", blocked: false, opens: 1, path: "/" }).sent, [], "새로 고침");
  assert.deepEqual(
    openDocument({ day: "2026-12-22", first: "2026-12-22", blocked: false, opens: 1, path: "/" }).sent.map(({ event }) => event),
    ["daily_visit", "return_visit"],
    "다음 날",
  );
});

test("브라우저에서: 다시 온 날은 접속자 다음에 다시 온 방문을 한 번, 같은 화면과 유입으로", () => {
  const back = openDocument({ day: "2026-12-20", first: "2026-12-01", blocked: false, opens: 3, path: "/t/dopamine" });
  assert.deepEqual(back.sent, [
    { event: "daily_visit", slug: "dopamine", source: "direct" },
    { event: "return_visit", slug: "dopamine", source: "direct" },
  ]);
  assert.deepEqual([back.day, back.first], ["2026-12-23", "2026-12-01"], "처음 온 날은 그대로");
  const sameDay = openDocument({ day: null, first: "2026-12-23", blocked: false, opens: 2, path: "/" });
  assert.deepEqual(sameDay.sent.map(({ event }) => event), ["daily_visit"], "처음 온 날에는 하루 표시가 지워져도 다시 온 것이 아니다");
});

test("브라우저에서: 한국 시간 자정을 넘긴 첫 화면이 다시 온 방문", () => {
  const before = openDocument({ day: null, first: "2026-12-22", blocked: false, opens: 1, path: "/", at: "2026-12-22T14:59:59Z" });
  assert.deepEqual(before.sent.map(({ event }) => event), ["daily_visit"], "한국 22일 23:59:59는 처음 온 날");
  const after = openDocument({ day: "2026-12-22", first: "2026-12-22", blocked: false, opens: 2, path: "/", at: "2026-12-22T15:00:00Z" });
  assert.deepEqual(after.sent.map(({ event }) => event), ["daily_visit", "return_visit"], "한국 23일 0시");
});

test("저장소가 막혀도 오류 없이, 문서를 열 때마다 한 번씩 센다. 다시 온 방문은 세지 않는다", () => {
  for (let open = 0; open < 2; open += 1) {
    const { sent } = openDocument({ day: null, blocked: true, opens: 2, path: "/" });
    assert.deepEqual(sent, [{ event: "daily_visit", slug: "home", source: "direct" }]);
  }
  for (const at of ["2026-12-23T03:00:00Z", "2026-12-23T16:00:00Z"]) {
    const { sent } = openDocument({ day: null, blocked: true, opens: 1, path: "/", at });
    assert.deepEqual(sent.map(({ event }) => event), ["daily_visit"], at);
  }
});

const marks = (values: Map<string, string>) => ({
  day: { read: () => values.get("day") ?? null, write: (day: string) => void values.set("day", day) },
  first: { read: () => values.get("first") ?? null, write: (day: string) => void values.set("first", day) },
});

test("다시 온 방문: 첫 방문, 같은 날 두 번, 다음 날, 그다음 날", () => {
  const values = new Map<string, string>();
  const { day, first } = marks(values);
  assert.deepEqual(countVisit(day, first, new Date("2026-12-23T01:00:00Z")), { daily: true, returning: false }, "첫 방문");
  assert.equal(values.get("first"), "2026-12-23");
  assert.deepEqual(countVisit(day, first, new Date("2026-12-23T10:00:00Z")), { daily: false, returning: false }, "같은 날 두 번째");
  assert.deepEqual(countVisit(day, first, new Date("2026-12-24T01:00:00Z")), { daily: true, returning: true }, "다음 날");
  assert.deepEqual(countVisit(day, first, new Date("2026-12-24T05:00:00Z")), { daily: false, returning: false }, "다음 날 두 번째");
  assert.deepEqual(countVisit(day, first, new Date("2026-12-30T01:00:00Z")), { daily: true, returning: true }, "며칠 뒤");
  assert.equal(values.get("first"), "2026-12-23", "처음 온 날은 바뀌지 않는다");
});

test("다시 온 방문: 한국 시간 자정 경계", () => {
  const { day, first } = marks(new Map());
  assert.deepEqual(countVisit(day, first, new Date("2026-12-23T14:59:59Z")), { daily: true, returning: false }, "한국 23일 23:59:59");
  assert.deepEqual(countVisit(day, first, new Date("2026-12-23T15:00:00Z")), { daily: true, returning: true }, "한국 24일 0시");
});

test("다시 온 방문: 처음 온 날이 비었으면 남아 있는 하루 표시의 날을 쓰고, 이상한 값은 오늘로 고친다", () => {
  const now = new Date("2026-12-24T03:00:00Z");
  const before = new Map([["day", "2026-12-23"]]);
  assert.deepEqual(countVisit(marks(before).day, marks(before).first, now), { daily: true, returning: true }, "이 기능 전에 왔던 브라우저");
  assert.equal(before.get("first"), "2026-12-23");

  const broken = new Map([["day", "어제"], ["first", "언젠가"]]);
  assert.deepEqual(countVisit(marks(broken).day, marks(broken).first, now), { daily: true, returning: false });
  assert.equal(broken.get("first"), "2026-12-24");

  const ahead = new Map([["day", "2026-12-31"]]);
  assert.deepEqual(countVisit(marks(ahead).day, marks(ahead).first, now), { daily: true, returning: false }, "시계가 뒤로 간 기기");
  assert.equal(ahead.get("first"), "2026-12-24");
});

test("다시 온 방문: 남지 않는 저장소면 하루 접속만 센다", () => {
  const values = new Map([["day", "2026-12-20"]]);
  assert.deepEqual(countVisit(marks(values).day, null, new Date("2026-12-24T03:00:00Z")), { daily: true, returning: false });
  assert.equal(values.has("first"), false);
});

test("서버는 daily_visit을 받아 합계만 늘리고, 모르는 이벤트는 받지 않는다", () => {
  const hit = parseHit({ event: "daily_visit", slug: "home", source: "kakao" });
  assert.deepEqual(hit, { event: "daily_visit", slug: "home", source: "kakao" });
  assert.equal(parseHit({ event: "daily_visitor", slug: "home", source: "kakao" }), null);
  assert.equal(parseHit({ event: "visit", slug: "home", source: "kakao" }), null);
  assert.equal(parseHit({ event: "return", slug: "home", source: "kakao" }), null);

  const db = openDb(":memory:");
  recordHit(db, hit!, new Date("2026-12-23T14:59:59Z"));
  recordHit(db, hit!, new Date("2026-12-23T03:00:00Z"));
  recordHit(db, hit!, new Date("2026-12-23T15:00:00Z"));
  assert.deepEqual(readMetrics(db), [
    { day: "2026-12-23", event: "daily_visit", slug: "home", source: "kakao", count: 2 },
    { day: "2026-12-24", event: "daily_visit", slug: "home", source: "kakao", count: 1 },
  ]);
});

test("서버는 return_visit을 받아 날짜·화면·유입별 합계만 늘린다", () => {
  const back = parseHit({ event: "return_visit", slug: "dopamine", source: "direct", first: "2026-12-01" });
  assert.deepEqual(back, { event: "return_visit", slug: "dopamine", source: "direct" }, "다른 값은 버린다");
  const db = openDb(":memory:");
  recordHit(db, back!, new Date("2026-12-23T14:59:59Z"));
  recordHit(db, back!, new Date("2026-12-23T15:00:00Z"));
  recordHit(db, back!, new Date("2026-12-24T01:00:00Z"));
  recordHit(db, { event: "daily_visit", slug: "dopamine", source: "direct" }, new Date("2026-12-24T01:00:00Z"));
  assert.deepEqual(readMetrics(db), [
    { day: "2026-12-23", event: "return_visit", slug: "dopamine", source: "direct", count: 1 },
    { day: "2026-12-24", event: "daily_visit", slug: "dopamine", source: "direct", count: 1 },
    { day: "2026-12-24", event: "return_visit", slug: "dopamine", source: "direct", count: 2 },
  ]);
  assert.deepEqual(visitorTotals(db, new Date("2026-12-24T03:00:00Z")), { today: 1, total: 1 }, "홈 접속자 수에는 더하지 않는다");
});

test("날짜별 표: 최근 며칠을 오래된 날부터, 없는 날은 0", () => {
  assert.deepEqual(lastDays(3, new Date("2026-12-23T15:00:00Z")), ["2026-12-22", "2026-12-23", "2026-12-24"]);
  const row = (day: string, event: string, count: number) => ({ day, event, slug: "home", source: "direct", count });
  const table = byDay(
    [row("2026-12-22", "daily_visit", 4), row("2026-12-22", "return_visit", 1), row("2026-12-22", "pageview", 9), row("2026-12-22", "pageview", 1), row("2026-12-24", "complete", 2), row("2026-12-20", "daily_visit", 7)],
    ["2026-12-22", "2026-12-23", "2026-12-24"],
  );
  assert.deepEqual(table, {
    "2026-12-22": { 접속자: 4, "다시 온": 1, "다시 온÷접속자": "25%", 방문: 10, 완료: 0 },
    "2026-12-23": { 접속자: 0, "다시 온": 0, "다시 온÷접속자": "-", 방문: 0, 완료: 0 },
    "2026-12-24": { 접속자: 0, "다시 온": 0, "다시 온÷접속자": "-", 방문: 0, 완료: 2 },
  });
});
