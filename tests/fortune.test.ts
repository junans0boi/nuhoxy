import assert from "node:assert/strict";
import { test } from "node:test";
import { LOVE, MONEY, OVERALL, PUNCHLINES, WORK } from "../content/fortune.ts";
import { daysInMonth, isValidBirth, MAX_BIRTH_YEAR, MIN_BIRTH_YEAR, readFortune } from "../lib/fortune.ts";

test("같은 생년월일은 같은 결과", () => {
  const birth = { year: 1996, month: 3, day: 14 };
  assert.deepEqual(readFortune(birth), readFortune({ ...birth }));
});

test("없는 날짜와 범위 밖은 거절한다", () => {
  assert.ok(isValidBirth({ year: 2000, month: 2, day: 29 }));
  for (const [year, month, day] of [
    [2001, 2, 29],
    [2000, 13, 1],
    [2000, 4, 31],
    [2000, 1, 0],
    [MIN_BIRTH_YEAR - 1, 1, 1],
    [MAX_BIRTH_YEAR + 1, 1, 1],
    [Number.NaN, 1, 1],
  ]) {
    assert.equal(readFortune({ year, month, day }), null, `${year}-${month}-${day}`);
  }
});

test("모든 문구가 나올 수 있고 한 문구에 쏠리지 않는다", () => {
  const pools = { overall: OVERALL, money: MONEY, work: WORK, love: LOVE, punchline: PUNCHLINES } as const;
  const counts = new Map<unknown, number>();
  let total = 0;
  for (let year = 1980; year <= 2010; year++) {
    for (let month = 1; month <= 12; month++) {
      for (let day = 1; day <= daysInMonth(year, month); day++) {
        for (const value of Object.values(readFortune({ year, month, day })!)) {
          counts.set(value, (counts.get(value) ?? 0) + 1);
        }
        total++;
      }
    }
  }
  for (const [name, pool] of Object.entries(pools)) {
    const fair = total / pool.length;
    pool.forEach((item, i) => {
      const count = counts.get(item) ?? 0;
      assert.ok(count > fair * 0.8 && count < fair * 1.2, `${name}[${i}]: ${count} / 기대 ${fair}`);
    });
  }
});
