import assert from "node:assert/strict";
import { test } from "node:test";
import fortune2027 from "../content/items/fortune-2027.ts";
import { birthDigits, birthLabel, birthProblem } from "../lib/fortune/birth.ts";
import { drawFortune, type FortuneCounts } from "../lib/fortune/draw.ts";
import { claimLines, parseLines, readLines, saveLines, showMine } from "../lib/fortune/lines.ts";
import { parseOutcome, readOutcome } from "../lib/play/store.ts";

const TODAY = "2026-12-22";
const { year, results, money, work, love } = fortune2027;
const COUNTS: FortuneCounts = { total: results.length, money: money.length, work: work.length, love: love.length };

/** 1990-01-01부터 2012-12-31까지 하루씩 */
const days: string[] = [];
for (let time = Date.UTC(1990, 0, 1); time <= Date.UTC(2012, 11, 31); time += 86_400_000) {
  days.push(birthDigits(new Date(time).toISOString().slice(0, 10)));
}
const draws = days.map((day) => drawFortune(year, day, COUNTS));

test("숫자만 8자리까지 남긴다", () => {
  assert.equal(birthDigits("2003.05.14"), "20030514");
  assert.equal(birthDigits("2003년 05월 14일생"), "20030514");
  assert.equal(birthDigits("200305149"), "20030514");
  assert.equal(birthDigits("생일"), "");
});

test("있는 날짜면 나이로 막지 않는다", () => {
  for (const day of ["19000101", "19550815", "20040229", "20000229", "20200301", "20261222"]) {
    assert.equal(birthProblem(day, TODAY), null, day);
  }
  assert.deepEqual(days.filter((day) => birthProblem(day, TODAY)), []);
});

test("읽을 수 없는 날짜는 고칠 곳을 알려 준다", () => {
  const cases: [string, RegExp][] = [
    ["", /8자리로 적어/],
    ["030514", /20030514로 적어/],
    ["18991231", /1900년부터/],
    ["00000000", /1900년부터/],
    ["20031301", /월을 확인/],
    ["20030014", /월을 확인/],
    ["20030500", /5월은 31일까지/],
    ["20030431", /4월은 30일까지/],
    ["20030229", /2003년 2월은 28일까지/],
    ["19000229", /2월은 28일까지/],
    ["20261223", /아직 오지 않은/],
    ["20990101", /아직 오지 않은/],
  ];
  for (const [digits, expected] of cases) assert.match(birthProblem(digits, TODAY) ?? "", expected, digits);
});

test("버튼에 쓰는 날짜", () => {
  assert.equal(birthLabel("20030504"), "2003년 5월 4일");
});

test("같은 생일은 늘 같은 운세다", () => {
  // 계산을 바꾸면 이미 본 사람의 운세가 달라진다. 이 값이 달라졌다면 되돌린다.
  assert.deepEqual(drawFortune(2027, "20030514", { total: 12, money: 12, work: 12, love: 13 }), { total: 11, money: 10, work: 4, love: 12 });
  assert.notDeepEqual(drawFortune(2028, "20030514", COUNTS), drawFortune(2027, "20030514", COUNTS), "해가 바뀌면 달라진다");
});

test("1990~2012년 모든 생일에서 총운이 고르게 나온다", () => {
  assert.equal(days.length, 8401);
  assert.equal(COUNTS.total, 12);
  for (let i = 0; i < COUNTS.total; i++) {
    const share = draws.filter(({ total }) => total === i).length / draws.length;
    assert.ok(share >= 0.06 && share <= 0.11, `${results[i].key}: ${(share * 100).toFixed(1)}%`);
  }
});

test("돈, 일, 연애도 모든 줄이 고르게 나온다", () => {
  for (const part of ["money", "work", "love"] as const) {
    for (let i = 0; i < COUNTS[part]; i++) {
      const share = draws.filter((draw) => draw[part] === i).length / draws.length;
      assert.ok(Math.abs(share * COUNTS[part] - 1) < 0.25, `${part} ${i}: ${(share * 100).toFixed(1)}%`);
    }
  }
});

test("이어지는 날짜와 같은 달 생일이 한 총운으로 몰리지 않는다", () => {
  let run = 1;
  let longest = 1;
  let same = 0;
  for (let i = 1; i < draws.length; i++) {
    const repeated = draws[i].total === draws[i - 1].total;
    run = repeated ? run + 1 : 1;
    longest = Math.max(longest, run);
    if (repeated) same++;
  }
  assert.ok(same / draws.length < 0.11, `이틀 연속 같음 ${same}번`);
  assert.ok(longest <= 5, `가장 길게 이어진 날 ${longest}일`);

  const months = Map.groupBy(draws.keys(), (i) => days[i].slice(0, 6));
  for (const [month, indexes] of months) {
    const kinds = new Set(indexes.map((i) => draws[i].total)).size;
    assert.ok(kinds >= 7, `${month}: 총운 ${kinds}가지뿐`);
  }
});

test("총운이 같아도 돈, 일, 연애는 따로 정해진다", () => {
  for (let i = 0; i < COUNTS.total; i++) {
    const group = draws.filter(({ total }) => total === i);
    assert.equal(new Set(group.map((draw) => draw.money)).size, COUNTS.money);
    assert.equal(new Set(group.map((draw) => draw.love)).size, COUNTS.love);
  }
});

test("돈, 일, 연애 번호는 총운마다 따로 남고, 맞지 않으면 버린다", () => {
  assert.equal(readLines("f", "a"), null);
  saveLines("f", "a", { total: 0, money: 3, work: 0, love: 12 });
  saveLines("f", "b", { total: 1, money: 1, work: 1, love: 1 });
  assert.equal(readLines("f", "a"), "[3,0,12,0]", "번호 말고는 남기지 않는다");
  assert.deepEqual(parseLines(readLines("f", "a"), COUNTS), { money: 3, work: 0, love: 12, friend: false });
  assert.equal(parseLines(readLines("f", "a"), { ...COUNTS, love: 12 }), null, "줄이 줄었다");
  for (const broken of [null, "{", "[1,2]", "[1,2,3]", '["1",2,3]']) assert.equal(parseLines(broken, COUNTS), null);
});

test("생일을 넣어 본 총운으로 돌아가면 그때의 내 것이나 친구 것으로 표시한다", () => {
  const draw = { total: 0, money: 0, work: 0, love: 0 };
  const current = () => parseOutcome(readOutcome("g"));
  claimLines("g", "linked");
  assert.equal(current(), null, "링크로 온 결과");
  saveLines("g", "mine", draw);
  saveLines("g", "theirs", draw, true);
  claimLines("g", "theirs");
  assert.deepEqual(current(), { key: "theirs", friend: true });
  claimLines("g", "mine");
  assert.deepEqual(current(), { key: "mine" });
  saveLines("g", "mine", draw, true);
  claimLines("g", "mine");
  assert.deepEqual(current(), { key: "mine", friend: true }, "친구도 같은 총운이 나왔다");
});

test("전각 숫자와 구분 기호가 섞인 생일도 읽는다", () => {
  assert.equal(birthDigits("２００３０５１４"), "20030514");
  assert.equal(birthDigits("２００３．05．１４"), "20030514");
});

test("총운이 같은 친구의 운세를 봐도 내 돈, 일, 연애로 돌아갈 수 있다", () => {
  const [mine, friend] = [{ total: 1, money: 2, work: 3, love: 4 }, { total: 1, money: 5, work: 6, love: 7 }];
  saveLines("same", "a", mine);
  saveLines("same", "a", friend, true);
  claimLines("same", "a");
  assert.equal(parseLines(readLines("same", "a"), COUNTS)?.money, 5);
  showMine("same", "a");
  assert.deepEqual(parseLines(readLines("same", "a"), COUNTS), { money: 2, work: 3, love: 4, friend: false });
  assert.deepEqual(parseOutcome(readOutcome("same")), { key: "a" });

  // 내 것은 다른 탭에서 봐서 총운만 안다.
  saveLines("same", "b", friend, true);
  claimLines("same", "b");
  showMine("same", "b");
  assert.equal(parseLines(readLines("same", "b"), COUNTS), null);
  assert.deepEqual(parseOutcome(readOutcome("same")), { key: "b" });
});
