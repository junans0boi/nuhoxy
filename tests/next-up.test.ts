import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schedule } from "../lib/content/publish.ts";
import { nextUp, teaser, upcoming, whenLabel } from "../lib/home/next.ts";

const at = (value: string) => Date.parse(value);

const PLAN: Schedule = {
  firstDay: "2026-12-23",
  first: ["a"],
  weekly: ["b", "c"],
  fixed: { d: "2026-12-31T18:00:00+09:00" },
  pins: [],
};

const item = (slug: string, review?: string, publishAt?: string) => ({ slug, review, publishAt });

test("승인된 편 가운데 가장 먼저 열리는 것", () => {
  const items = [item("a", "x"), item("b", "x"), item("c", "x"), item("d", "x")];
  assert.equal(nextUp(items, at("2026-12-24T00:00:00+09:00"), PLAN)?.item.slug, "b");
  assert.equal(nextUp(items, at("2026-12-30T18:00:00+09:00"), PLAN)?.item.slug, "d");
  assert.equal(nextUp(items, at("2027-01-07T00:00:00+09:00"), PLAN), undefined);
});

test("승인 전인 편은 예고하지 않는다", () => {
  const items = [item("b"), item("d", "x")];
  assert.equal(nextUp(items, at("2026-12-24T00:00:00+09:00"), PLAN)?.item.slug, "d");
});

test("publishAt이 있으면 그 시각", () => {
  const items = [item("b", "x"), item("e", "x", "2026-12-25T09:30:00+09:00")];
  const next = nextUp(items, at("2026-12-24T00:00:00+09:00"), PLAN);
  assert.equal(next?.item.slug, "e");
  assert.equal(whenLabel(next!.time), "12월 25일(금) 오전 9시 30분");
});

test("때를 한국 시간으로 적는다", () => {
  assert.equal(whenLabel(at("2026-12-30T18:00:00+09:00")), "12월 30일(수) 저녁 6시");
  assert.equal(whenLabel(at("2027-01-06T00:00:00+09:00")), "1월 6일(수) 0시");
  assert.equal(whenLabel(at("2027-01-06T14:00:00+09:00")), "1월 6일(수) 오후 2시");
  assert.equal(whenLabel(at("2027-01-06T12:00:00+09:00")), "1월 6일(수) 낮 12시");
});

test("공개 예정: 승인된 편만 여는 순서대로", () => {
  const list = upcoming(
    [
      { slug: "late", review: "2026-12-23", publishAt: "2027-01-13T18:00:00+09:00" },
      { slug: "soon", review: "2026-12-23", publishAt: "2026-12-30T18:00:00+09:00" },
      { slug: "draft", publishAt: "2027-01-06T18:00:00+09:00" },
      { slug: "open", review: "2026-12-23", publishAt: "2026-12-20T18:00:00+09:00" },
    ],
    Date.parse("2026-12-23T12:00:00+09:00"),
  );
  assert.deepEqual(list.map(({ item }) => item.slug), ["soon", "late"]);
});

test("홈에서 잠근 편도 예고한다. 같은 날 편은 적은 순서대로, 가장 먼저 열릴 날의 편은 모두 보인다", () => {
  const plan: Schedule = { ...PLAN, first: ["a", "m", "k", "z"], locked: [{ opens: "2026-12-28", slugs: ["z", "k", "m"] }] };
  const list = upcoming(["a", "b", "c", "k", "m", "z"].map((slug) => item(slug, "x")), at("2026-12-24T00:00:00+09:00"), plan);
  assert.deepEqual(list.map(({ item }) => item.slug), ["z", "k", "m", "b", "c"]);
  const names = ({ shown, together, more }: ReturnType<typeof teaser<{ slug: string }>>) => [shown.map(({ item }) => item.slug).join(""), together, more];
  assert.deepEqual(names(teaser(list, 2)), ["zkm", 3, 2]);
  assert.deepEqual(names(teaser(list, 4)), ["zkmb", 3, 1]);
  assert.deepEqual(names(teaser(list.slice(3), 4)), ["bc", 1, 0]);
});
