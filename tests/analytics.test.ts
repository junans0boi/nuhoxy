import assert from "node:assert/strict";
import { test } from "node:test";
import { detectSource, parseHit, slugFromPath } from "../lib/analytics/events.ts";
import { openDb } from "../lib/server/db.ts";
import { isArrival, isOwn, parseSharedLink } from "../lib/analytics/visit.ts";
import { readMetrics, recordHit } from "../lib/server/metrics.ts";

test("주소에서 콘텐츠 이름만 남긴다", () => {
  assert.equal(slugFromPath("/"), "home");
  assert.equal(slugFromPath("/t/dopamine/play"), "dopamine");
  assert.equal(slugFromPath("/t/love/r/some-result"), "love");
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
  for (const event of ["spicy_open", "spicy_save", "spicy_share"]) assert.deepEqual(parseHit({ ...hit, event }), { ...hit, event });
  assert.equal(parseHit({ ...hit, event: "spicy_view" }), null);
  assert.equal(parseHit({ ...hit, source: "x" }), null);
  assert.equal(parseHit({ ...hit, slug: "1999-01-01" }), null);
  assert.equal(parseHit({ ...hit, slug: "love/abc" }), null);
});

test("KST 날짜별로 횟수만 더한다", () => {
  const db = openDb(":memory:");
  const hit = { event: "pageview", slug: "home", source: "direct" } as const;
  recordHit(db, hit, new Date("2026-12-19T14:00:00Z"));
  recordHit(db, hit, new Date("2026-12-19T14:30:00Z"));
  recordHit(db, hit, new Date("2026-12-19T15:00:00Z"));
  assert.deepEqual(readMetrics(db).map((r) => [r.day, r.count]), [
    ["2026-12-19", 2],
    ["2026-12-20", 1],
  ]);
});

test("친구에게서 받는 주소: 결과, 맞히기 문제, 채점표", () => {
  assert.deepEqual(parseSharedLink("/t/dopamine/r/monk", ""), { slug: "dopamine", mark: "monk" });
  assert.deepEqual(parseSharedLink("/t/pick-me/r/all", "?s=abc"), { slug: "pick-me", mark: "abc" });
  assert.deepEqual(parseSharedLink("/t/pick-me/play", "?p=abc&q=2"), { slug: "pick-me", mark: "abc" });
  assert.deepEqual(parseSharedLink("/t/pick-me/play", "?s=def"), { slug: "pick-me", mark: "def" });
});

test("친구 링크가 아닌 주소", () => {
  for (const [pathname, search] of [
    ["/", ""],
    ["/saved", ""],
    ["/t/dopamine", "?p=abc"],
    ["/t/dopamine/play", ""],
    ["/t/dopamine/play", "?q=3"],
    ["/t/pick-me/play", "?p="],
    ["/t/dopamine/r", ""],
    ["/t/%EB%82%98/r/x", ""],
  ]) {
    assert.equal(parseSharedLink(pathname, search), null, pathname + search);
  }
});

test("밖에서 막 들어온 것만 도착으로 본다", () => {
  const origin = "https://nuhoxy.com";
  const arrival = (navigation: string | undefined, referrer: string) => isArrival({ navigation, referrer, origin });
  assert.ok(arrival("navigate", ""), "메신저는 유입 주소를 주지 않는다");
  assert.ok(arrival(undefined, ""));
  assert.ok(arrival("navigate", "https://l.instagram.com/"));
  assert.ok(!arrival("reload", ""));
  assert.ok(!arrival("back_forward", "https://l.instagram.com/"));
  assert.ok(!arrival("navigate", "https://nuhoxy.com/t/dopamine"), "사이트 안에서 새 탭으로 연 링크");
});

test("내 결과와 내가 만든 문제, 채점표는 친구 링크가 아니다", () => {
  const none = { outcome: null, saved: null, device: null };
  const link = { slug: "pick-me", mark: "abc" };
  assert.ok(!isOwn(link, none));
  assert.ok(isOwn(link, { ...none, outcome: '{"key":"abc"}' }));
  assert.ok(isOwn(link, { ...none, saved: '[{"slug":"pick-me","key":"abc","date":"2026-12-22"}]' }));
  assert.ok(!isOwn(link, { ...none, saved: '[{"slug":"other","key":"abc","date":"2026-12-22"}]' }));
  assert.ok(isOwn(link, { ...none, device: '{"quizzes":["abc"],"sheets":[]}' }));
  assert.ok(isOwn(link, { ...none, device: '{"quizzes":[],"sheets":["abc"]}' }));
  // 등급은 같고 맞힌 개수가 다르면 친구의 모의고사 결과다.
  const exam = { slug: "exam", mark: "abc", score: 7 };
  const saved = (score: string) => ({ ...none, saved: `[{"slug":"exam","key":"abc","date":"2026-12-22"${score}}]` });
  assert.ok(isOwn(exam, saved(',"score":7')));
  assert.ok(!isOwn(exam, saved(',"score":10')));
  assert.ok(!isOwn(exam, saved("")));
  assert.deepEqual(parseSharedLink("/t/exam/r/abc", "?n=7"), exam);
  assert.ok(!isOwn(link, { outcome: "깨짐", saved: "깨짐", device: "깨짐" }));
});
