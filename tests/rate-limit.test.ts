import assert from "node:assert/strict";
import { test } from "node:test";
import { openDb } from "../lib/server/db.ts";
import { apiHandler, json } from "../lib/server/http.ts";
import { consumeDaily, enforceIpLimit } from "../lib/server/rate-limit.ts";

// KST 2026-12-19 23:59 / 2026-12-20 00:00
const beforeMidnight = new Date("2026-12-19T14:59:00Z");
const afterMidnight = new Date("2026-12-19T15:00:00Z");

test("한도까지만 허용하고 KST 자정에 초기화한다", () => {
  const db = openDb(":memory:");
  const use = (now: Date, key = "a") => consumeDaily(db, { scope: "s", key, limit: 2, now });
  assert.deepEqual([use(beforeMidnight), use(beforeMidnight), use(beforeMidnight)], [true, true, false]);
  assert.ok(use(beforeMidnight, "b"), "다른 대상은 따로 센다");
  assert.ok(use(afterMidnight));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM rate_limits").get()?.n, 1, "지난 기록 삭제");
});

test("범위가 다르면 따로 세고, 한도 0은 모두 거절", () => {
  const db = openDb(":memory:");
  assert.ok(consumeDaily(db, { scope: "x", key: "a", limit: 1 }));
  assert.ok(consumeDaily(db, { scope: "y", key: "a", limit: 1 }));
  assert.ok(!consumeDaily(db, { scope: "z", key: "a", limit: 0 }));
});

test("초과 요청은 429", async () => {
  const db = openDb(":memory:");
  const handler = apiHandler((request) => {
    enforceIpLimit(request, "t", 1, { db });
    return json({ ok: true });
  });
  const request = () => new Request("http://localhost/", { headers: { "x-real-ip": "203.0.113.7" } });
  assert.equal((await handler(request(), undefined)).status, 200);
  const second = await handler(request(), undefined);
  assert.equal(second.status, 429);
  assert.equal((await second.json()).error.code, "rate_limited");
  const stored = db.prepare("SELECT key FROM rate_limits").get();
  assert.ok(!String(stored?.key).includes("203.0.113.7"));
});
