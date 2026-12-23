import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { EventName } from "../lib/analytics/events.ts";
import { formatCount, parseVisitors, visitorLine, visitorParts } from "../lib/analytics/visitors.ts";
import { dbPath, existingDb, openDb } from "../lib/server/db.ts";
import { recordHit, visitorTotals } from "../lib/server/metrics.ts";
import { VISITORS_CACHE, visitorsResponse } from "../lib/server/visitors.ts";

const hit = (db: ReturnType<typeof openDb>, at: string, event: EventName = "daily_visit", slug = "home") =>
  recordHit(db, { event, slug, source: "direct" }, new Date(at));

test("빈 DB는 0, 0", () => {
  assert.deepEqual(visitorTotals(openDb(":memory:")), { today: 0, total: 0 });
});

test("오늘은 오늘 날짜의 합, 누적은 모든 날의 합. 다른 이벤트는 세지 않는다", () => {
  const db = openDb(":memory:");
  hit(db, "2026-12-20T03:00:00Z");
  hit(db, "2026-12-21T03:00:00Z", "daily_visit", "dopamine");
  hit(db, "2026-12-22T03:00:00Z");
  hit(db, "2026-12-22T04:00:00Z", "daily_visit", "saved");
  recordHit(db, { event: "daily_visit", slug: "home", source: "kakao" }, new Date("2026-12-22T05:00:00Z"));
  for (const event of ["pageview", "start", "complete", "friend_visit"] as const) hit(db, "2026-12-22T06:00:00Z", event);
  assert.deepEqual(visitorTotals(db, new Date("2026-12-22T10:00:00Z")), { today: 3, total: 5 });
  assert.deepEqual(visitorTotals(db, new Date("2026-12-23T10:00:00Z")), { today: 0, total: 5 }, "아직 아무도 안 온 날");
});

test("오늘은 한국 시간 자정에 바뀐다", () => {
  const db = openDb(":memory:");
  hit(db, "2026-12-22T14:59:59Z"); // KST 12월 22일 23:59:59
  hit(db, "2026-12-22T15:00:00Z"); // KST 12월 23일 00:00:00
  hit(db, "2026-12-22T15:30:00Z");
  assert.deepEqual(visitorTotals(db, new Date("2026-12-22T14:59:59Z")), { today: 1, total: 3 });
  assert.deepEqual(visitorTotals(db, new Date("2026-12-22T15:00:00Z")), { today: 2, total: 3 });
});

test("응답은 { today, total }과 1분 공개 캐시", async () => {
  const db = openDb(":memory:");
  hit(db, "2026-12-23T01:00:00Z");
  hit(db, "2026-12-22T01:00:00Z");
  const response = visitorsResponse(db, new Date("2026-12-23T02:00:00Z"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), VISITORS_CACHE);
  assert.equal(VISITORS_CACHE, "public, max-age=60");
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  assert.deepEqual(await response.json(), { today: 1, total: 2 });
  assert.deepEqual(await visitorsResponse(null).json(), { today: 0, total: 0 });
});

test("측정 파일이 없으면 읽으면서 만들지 않는다", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-visitors-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const before = process.env.DATA_DIR;
  t.after(() => (before === undefined ? delete process.env.DATA_DIR : (process.env.DATA_DIR = before)));

  process.env.DATA_DIR = path.join(dir, "data");
  assert.equal(existingDb(), null);
  assert.equal(existsSync(path.dirname(dbPath())), false);
  openDb(dbPath()).close();
  assert.ok(existingDb(), "파일이 생긴 뒤에는 연다");
});

test("숫자는 천 단위 쉼표", () => {
  assert.equal(formatCount(0), "0");
  assert.equal(formatCount(999), "999");
  assert.equal(formatCount(1000), "1,000");
  assert.equal(formatCount(1234567), "1,234,567");
  assert.deepEqual(visitorParts({ today: 3, total: 1204 }), ["오늘 3명", "누적 1,204명"]);
  assert.equal(visitorLine({ today: 12, total: 34567 }), "오늘 12명 · 누적 34,567명");
});

test("응답 모양이 틀리면 null", () => {
  assert.deepEqual(parseVisitors({ today: 1, total: 2 }), { today: 1, total: 2 });
  for (const body of [null, "x", [], {}, { today: "1", total: 2 }, { today: -1, total: 2 }, { today: 1.5, total: 2 }, { today: 3, total: 2 }]) {
    assert.equal(parseVisitors(body), null, JSON.stringify(body));
  }
});
