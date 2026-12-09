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

test("문구를 다듬어도 같은 생년월일의 결과 번호는 그대로다", () => {
  // 목록 길이·순서가 바뀌면 이미 결과를 본 사람의 운세가 달라진다(content/fortune.ts 주석).
  assert.deepEqual(
    [OVERALL.length, MONEY.length, WORK.length, LOVE.length, PUNCHLINES.length],
    [12, 10, 10, 10, 14],
  );
  const indexes = (year: number, month: number, day: number) => {
    const fortune = readFortune({ year, month, day })!;
    return [
      OVERALL.indexOf(fortune.overall),
      MONEY.indexOf(fortune.money),
      WORK.indexOf(fortune.work),
      LOVE.indexOf(fortune.love),
      PUNCHLINES.indexOf(fortune.punchline),
    ];
  };
  assert.deepEqual(indexes(2000, 2, 29), [0, 7, 6, 5, 1]);
  assert.deepEqual(indexes(1955, 6, 15), [9, 2, 2, 4, 4]);
  assert.deepEqual(indexes(2015, 11, 30), [10, 4, 2, 9, 11]);
});

test("사고·건강·죽음을 내다보는 말이 없다", () => {
  const texts = [
    ...OVERALL.flatMap((item) => [item.title, item.text]),
    ...[...MONEY, ...WORK, ...LOVE].flatMap((line) => [line.short, line.text]),
    ...PUNCHLINES,
  ];
  for (const text of texts) {
    assert.doesNotMatch(text, /사고|사망|죽|다치|아프|아플|병원|질병|수술|번아웃|주의보|불운|액운/, text);
  }
});

test("돈·일·연애의 짧은 말은 총운 제목처럼 '해'로 끝나지 않는다", () => {
  // 카드에 '…는 해' 다음 줄에 다시 '…의 해'가 오면 같은 말이 겹쳐 보인다.
  for (const line of [...MONEY, ...WORK, ...LOVE]) {
    assert.doesNotMatch(line.short, / 해$/, line.short);
  }
});
