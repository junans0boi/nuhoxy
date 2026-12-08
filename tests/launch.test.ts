import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { isLaunched, LAUNCH_SCHEDULE, launchClock } from "../lib/launch.ts";
import { sitemapPaths } from "../lib/share/sitemap.ts";
import { EXTRA_ITEMS } from "../lib/tests/hub.ts";

const at = (value: string) => Date.parse(value);

test("일정의 키는 모두 실제 콘텐츠이고 로컬 콘텐츠는 모두 일정이 있다", () => {
  const known = [...LOCAL_TESTS.map((item) => item.slug), ...EXTRA_ITEMS.map((item) => item.key)];
  assert.deepEqual(Object.keys(LAUNCH_SCHEDULE).sort(), [...known].sort());
});

test("트리 오픈 기간에는 다른 콘텐츠가 모두 닫혀 있다", () => {
  const now = at("2026-12-19T00:00:00+09:00");
  for (const key of Object.keys(LAUNCH_SCHEDULE)) assert.equal(isLaunched(key, now), false, key);
  assert.equal(isLaunched("tree", now), true);
});

test("오픈일 0시(KST)에 열린다", () => {
  assert.equal(isLaunched("dopamine", at("2027-01-08T23:59:59+09:00")), false);
  assert.equal(isLaunched("dopamine", at("2027-01-09T00:00:00+09:00")), true);
  assert.equal(isLaunched("fortune", at("2027-01-09T00:00:00+09:00")), true);
  assert.equal(isLaunched("love", at("2027-01-09T00:00:00+09:00")), false);
  assert.equal(isLaunched("minority", at("2027-02-06T00:00:00+09:00")), true);
});

test("일정에 없는 콘텐츠(Notion에서 새로 추가한 테스트)는 바로 열린다", () => {
  assert.equal(isLaunched("new-notion-test", 0), true);
});

test("LAUNCH_PREVIEW_AT은 시간대가 있어야 하고, 없으면 현재 시각을 쓴다", () => {
  assert.equal(launchClock({}, 123), 123);
  assert.equal(launchClock({ LAUNCH_PREVIEW_AT: "" }, 123), 123);
  assert.equal(launchClock({ LAUNCH_PREVIEW_AT: "2027-03-01T00:00:00+09:00" }, 123), at("2027-03-01T00:00:00+09:00"));
  assert.throws(() => launchClock({ LAUNCH_PREVIEW_AT: "2027-03-01T00:00:00" }));
  assert.throws(() => launchClock({ LAUNCH_PREVIEW_AT: "다음 주" }));
});

test("sitemap에는 열린 콘텐츠만 오른다", () => {
  const closed = sitemapPaths([], () => false);
  assert.ok(!closed.includes("/fortune") && !closed.includes("/t/minority"));
  assert.ok(closed.includes("/") && closed.includes("/tree"));
  const open = sitemapPaths([], () => true);
  assert.ok(open.includes("/fortune") && open.includes("/t/minority"));
});
