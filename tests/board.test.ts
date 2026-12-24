import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schedule } from "../lib/content/publish.ts";
import { homeOrder, newestCase } from "../lib/home/board.ts";

const NOW = Date.parse("2027-03-01T12:00:00+09:00");

test("최근 공개한 것부터, 공개 시각이 없으면 뒤로, 아직 안 열린 것은 맨 뒤로", () => {
  const items = [
    { slug: "zebra" },
    { slug: "second" },
    { slug: "april", publishAt: "2027-04-05T18:00:00+09:00" },
    { slug: "february", publishAt: "2027-02-22T18:00:00+09:00" },
    { slug: "first" },
    { slug: "march-10", publishAt: "2027-03-10T18:00:00+09:00" },
    { slug: "january", publishAt: "2027-01-05T18:00:00+09:00" },
    { slug: "apple" },
  ];
  assert.deepEqual(
    homeOrder(items, NOW, { firstDay: "2026-12-28", first: ["first", "gone", "second"], weekly: [], fixed: {}, pins: [] }).map(
      (item) => item.slug,
    ),
    ["february", "january", "first", "second", "apple", "zebra", "march-10", "april"],
  );
});

test("새 사건: 가장 최근에 열린 편, 함께 열렸으면 번호가 가장 큰 편. 고정은 상관없다", () => {
  const plan: Schedule = {
    firstDay: "2027-02-10",
    first: ["one", "two", "three"],
    weekly: ["four", null, "five"],
    fixed: {},
    pins: [{ slug: "one", from: "2027-02-10", to: "2027-04-01" }],
  };
  const items = ["anytime", "five", "one", "four", "three", "two"].map((slug) => ({ slug }));
  const newest = (when: string) => {
    const found = newestCase(items, Date.parse(when), plan);
    return found && [found.item.slug, found.fresh];
  };
  assert.equal(newest("2027-02-09T23:59:59+09:00"), undefined, "공개 시각이 없는 편은 새 사건이 아니다");
  assert.deepEqual(newest("2027-02-10T00:00:00+09:00"), ["three", true]);
  assert.deepEqual(newest("2027-02-17T17:59:59+09:00"), ["three", false]);
  assert.deepEqual(newest("2027-02-17T18:00:00+09:00"), ["four", true]);
  assert.deepEqual(newest("2027-03-01T12:00:00+09:00"), ["four", false], "쉬는 주 뒤에는 이번 주 것이 아니다");
  assert.deepEqual(newest("2027-03-03T18:00:00+09:00"), ["five", true]);
  assert.equal(newestCase([], NOW, plan), undefined);
});
