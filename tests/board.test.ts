import assert from "node:assert/strict";
import { test } from "node:test";
import type { ColorKey } from "../lib/content/types.ts";
import { boardSizes, homeOrder, placeDesktop, placeMobile, spreadColors, touchingPairs } from "../lib/home/board.ts";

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

test("콘텐츠가 몇 개든 모바일과 PC 모두 빈칸이 없고 첫 칸이 넓다", () => {
  assert.deepEqual(boardSizes(0), []);
  for (let count = 1; count <= 40; count++) {
    const sizes = boardSizes(count);
    assert.equal(sizes.length, count);
    assert.notEqual(sizes[0], "one");
    for (const rows of [placeMobile(sizes), placeDesktop(sizes)]) {
      const cells = rows.flat();
      assert.ok(!cells.includes(undefined), `${count}개일 때 빈칸이 있다`);
      assert.equal(new Set(cells).size, count);
    }
  }
});

test("맞닿은 칸을 두 화면 모두에서 찾는다", () => {
  // PC는 [0 0 1 2 / 0 0 3 4], 모바일은 [0 0 / 1 2 / 3 4]
  const pairs = new Set(touchingPairs(boardSizes(5)).map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
  assert.deepEqual([...pairs].sort(), ["0-1", "0-2", "0-3", "1-2", "1-3", "2-4", "3-4"]);
});

test("같은 색이 맞닿지 않게 하되 순서는 꼭 필요한 만큼만 바꾼다", () => {
  const colors = (list: string) => list.split(" ").map((color, i) => ({ id: i, color: color as ColorKey }));

  const fine = colors("purple yellow pink red green");
  assert.deepEqual(spreadColors(fine, boardSizes(5)), fine, "문제없으면 그대로");

  const clash = colors("purple yellow yellow pink red green sky orange");
  const spread = spreadColors(clash, boardSizes(8));
  assert.equal(spread[0], clash[0]);
  assert.equal(spread[1], clash[1]);
  assert.equal(new Set(spread).size, 8, "빠지거나 겹치는 것이 없다");
  for (const [a, b] of touchingPairs(boardSizes(8))) assert.notEqual(spread[a].color, spread[b].color);

  // 앞의 두 칸을 고정하면 같은 색이어도 그 자리에 두고, 뒤의 칸만 옮긴다.
  const kept = spreadColors(colors("orange orange green purple yellow pink sky red"), boardSizes(8), 2);
  assert.deepEqual(kept.map((item) => item.id).slice(0, 2), [0, 1]);
  for (const [a, b] of touchingPairs(boardSizes(8))) if (Math.max(a, b) >= 2) assert.notEqual(kept[a].color, kept[b].color);

  // 8가지 색이 두 번 넘게 돌아와도 5~20개 모두 풀린다.
  const palette = "red red orange orange sky purple purple green green yellow yellow pink blue";
  for (let count = 5; count <= 20; count++) {
    const items = colors(`${palette} ${palette}`).slice(0, count);
    const result = spreadColors(items, boardSizes(count));
    for (const [a, b] of touchingPairs(boardSizes(count))) assert.notEqual(result[a].color, result[b].color, `${count}개`);
  }
});

test("방법이 없으면 순서대로 두고, 후보가 더 많으면 앞에서부터 고른다", () => {
  const red = Array.from({ length: 20 }, (_, id) => ({ id, color: "red" as const }));
  assert.deepEqual(spreadColors(red, boardSizes(20)), red);
  const mixed = [...red.slice(0, 14), { id: 98, color: "sky" as const }, { id: 99, color: "blue" as const }];
  assert.equal(spreadColors(mixed, boardSizes(16)).length, 16);

  const pool = [
    { id: 1, color: "red" as const },
    { id: 2, color: "red" as const },
    { id: 3, color: "blue" as const },
    { id: 4, color: "sky" as const },
    { id: 5, color: "pink" as const },
  ];
  assert.deepEqual(spreadColors(pool, ["one", "one", "one", "one"]).map((item) => item.id), [1, 3, 4, 2]);
});
