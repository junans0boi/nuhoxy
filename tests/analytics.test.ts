import assert from "node:assert/strict";
import { test } from "node:test";
import { detectSource, parseHit, slugFromPath } from "../lib/analytics/events.ts";
import { openDb } from "../lib/server/db.ts";
import { readMetrics, recordHit } from "../lib/server/metrics.ts";

test("주소에서 트리 id와 결과 키를 버린다", () => {
  assert.equal(slugFromPath("/"), "home");
  assert.equal(slugFromPath("/tree/AbC123/own"), "tree");
  assert.equal(slugFromPath("/t/dopamine/play"), "dopamine");
  assert.equal(slugFromPath("/r/love/some-result"), "love");
  assert.equal(slugFromPath("/privacy"), "privacy");
  assert.equal(slugFromPath("/unknown/secret"), "other");
});

test("유입 분류", () => {
  const source = (referrer: string, ua = "Mozilla/5.0") => detectSource(referrer, ua, "nuhoxy.com");
  assert.equal(source("", "Mozilla/5.0 Instagram 300.0"), "instagram");
  assert.equal(source("", "Mozilla/5.0 KAKAOTALK 10.0"), "kakao");
  assert.equal(source("https://l.instagram.com/?u=x"), "instagram");
  assert.equal(source("https://www.google.co.kr/"), "search");
  assert.equal(source("https://m.search.naver.com/search.naver?query=x"), "search");
  assert.equal(source("https://mail.naver.com/"), "other");
  assert.equal(source(""), "direct");
  assert.equal(source("https://nuhoxy.com/about"), "direct");
});

test("본문 검사", () => {
  const hit = { event: "start", slug: "love", source: "direct" };
  assert.deepEqual(parseHit(hit), hit);
  assert.equal(parseHit({ ...hit, event: "click" }), null);
  assert.equal(parseHit({ ...hit, source: "x" }), null);
  assert.equal(parseHit({ ...hit, slug: "1999-01-01" }), null);
  assert.equal(parseHit({ ...hit, slug: "tree/abc" }), null);
  assert.equal(parseHit({ ...hit, slug: "tree-abc123" })?.slug, "tree");
});

test("KST 날짜별로 횟수만 더한다", () => {
  const db = openDb(":memory:");
  const hit = { event: "pageview", slug: "home", source: "direct" } as const;
  recordHit(db, hit, new Date("2026-12-19T14:00:00Z"));
  recordHit(db, hit, new Date("2026-12-19T14:30:00Z"));
  recordHit(db, hit, new Date("2026-12-19T15:00:00Z"));
  assert.deepEqual(readMetrics(db, "2026-12-19").map((r) => [r.day, r.count]), [
    ["2026-12-19", 2],
    ["2026-12-20", 1],
  ]);
  assert.equal(readMetrics(db, "2026-12-20").length, 1);
});
