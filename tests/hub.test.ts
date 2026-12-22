import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { filterItems, testMeta, toHubItems, treePhase } from "../lib/tests/hub.ts";

test("시즌 콘텐츠가 맨 앞에 온다", () => {
  const [first, second] = LOCAL_TESTS;
  const items = toHubItems([first, { ...second, season: true }], []);
  assert.deepEqual(items.map((item) => item.href), [`/t/${second.slug}`, `/t/${first.slug}`]);
});

test("카테고리와 검색어로 거른다", () => {
  const items = toHubItems(LOCAL_TESTS, []);
  assert.equal(filterItems(items, null, "  ").length, items.length);
  assert.deepEqual(filterItems(items, "연애", "").map((item) => item.href), ["/t/love"]);
  assert.deepEqual(filterItems(items, null, "도파민중독").map((item) => item.href), ["/t/dopamine"]);
  assert.equal(filterItems(items, "직장", "도파민").length, 0);
});

test("배너 단계는 KST 기준 시각에 바뀐다", () => {
  assert.equal(treePhase(Date.parse("2026-12-24T23:59:59+09:00")), "before");
  assert.equal(treePhase(Date.parse("2026-12-25T00:00:00+09:00")), "open");
  assert.equal(treePhase(Date.parse("2027-01-31T00:00:00+09:00")), "closed");
});

test("목록 정보는 문항 수와 10초씩 잡은 시간이다", () => {
  assert.deepEqual(testMeta(12), ["12문항", "약 2분"]);
  assert.deepEqual(testMeta(15), ["15문항", "약 3분"]);
  assert.deepEqual(testMeta(3), ["3문항", "약 1분"]);
  const items = toHubItems(LOCAL_TESTS, []);
  assert.ok(items.every((item) => item.meta.length === 2));
});
