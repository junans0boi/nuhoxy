import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { OVERALL } from "../content/fortune.ts";
import { MINORITY_TIERS, minorityTier } from "../lib/minority/tiers.ts";
import {
  EXTRA_ITEMS,
  filterItems,
  hubCategories,
  hubHref,
  testMeta,
  toHomeItems,
  toHubItems,
  treePhase,
} from "../lib/tests/hub.ts";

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

test("홈 줄은 테스트면 진행 화면으로, 나머지는 첫 화면으로 바로 간다", () => {
  const items = toHomeItems(LOCAL_TESTS, EXTRA_ITEMS);
  for (const test of LOCAL_TESTS) {
    const item = items.find((entry) => entry.href === `/t/${test.slug}`)!;
    assert.equal(item.start, `/t/${test.slug}/play`);
  }
  assert.equal(items.find((item) => item.href === "/fortune")?.start, "/fortune");
  assert.equal(items.find((item) => item.href === "/t/minority")?.start, "/t/minority");
});

test("상세 패널은 실제 콘텐츠에서 문항·결과 수와 유형을 가져온다", () => {
  const [dopamine] = LOCAL_TESTS;
  const item = toHomeItems([dopamine], []).at(0)!;
  assert.equal(item.detail.intro, dopamine.intro);
  assert.deepEqual(item.detail.facts, [
    ["문항", `${dopamine.questions.length}개`],
    ["시간", `약 ${testMeta(dopamine.questions.length)[1].replace(/\D/g, "")}분`],
    ["결과", `${dopamine.results.length}가지`],
  ]);
  assert.equal(item.detail.list.kind, "types");
  if (item.detail.list.kind === "types") {
    assert.deepEqual(
      item.detail.list.items.map((type) => type.title),
      dopamine.results.map((result) => result.title),
    );
  }
});

test("유형이 8개를 넘으면 6개만 싣고 나머지 수를 적는다", () => {
  const fortune = EXTRA_ITEMS.find((item) => item.key === "fortune")!;
  assert.equal(fortune.detail.list.kind, "types");
  if (fortune.detail.list.kind === "types") {
    assert.equal(fortune.detail.list.items.length, 6);
    assert.equal(fortune.detail.list.more, OVERALL.length - 6);
  }
});

test("분류 탭은 목록에 처음 나오는 순서다", () => {
  assert.deepEqual(hubCategories(toHubItems(LOCAL_TESTS, EXTRA_ITEMS)), ["운세", "심리", "직장", "연애", "게임"]);
});

test("거르기 조건은 홈 주소에 싣는다", () => {
  assert.equal(hubHref(null, ""), "/");
  assert.equal(hubHref(null, "   "), "/");
  assert.equal(hubHref("심리", ""), `/?c=${encodeURIComponent("심리")}`);
  assert.equal(new URL(hubHref("직장", "퇴사"), "https://x").searchParams.get("q"), "퇴사");
});

test("소수파 지수 구간", () => {
  assert.equal(minorityTier(0), MINORITY_TIERS[0]);
  assert.equal(minorityTier(30).range, "30% 이하");
  assert.equal(minorityTier(31).range, "60% 이하");
  assert.equal(minorityTier(100).range, "그 이상");
});
