import assert from "node:assert/strict";
import { test } from "node:test";
import { countHits, decodeSheet, encodeQuiz, encodeSheet, type Quiz, type Side } from "../lib/pick/code.ts";
import { type Device, parseDevice, readDevice, remember, subscribeDevice } from "../lib/pick/device.ts";
import { type Challenge, makeQuiz, makeSheet, playView, sheetFor, sheetMessage, sheetPath, sheetRole } from "../lib/pick/flow.ts";
import { pickItem } from "./fixtures.ts";

const V = 1;
const EMPTY: Device = { quizzes: [], sheets: [] };
const view = (query: string, device = EMPTY) => playView(new URLSearchParams(query), device, V);
const a: Quiz = { picks: [0, 1, 0, 1, 1], salt: 12 };
const b: Quiz = { picks: [1, 1, 0, 0, 1], salt: 700 };
const code = (quiz: Quiz) => encodeQuiz(quiz, V);
const guessing = (query: string, device = EMPTY): Challenge => {
  const found = view(query, device);
  assert.equal(found.name, "guess");
  return (found as { challenge: Challenge }).challenge;
};

test("두 사람이 한 바퀴 돌고 서로의 점수까지 본다", () => {
  const { slug, results } = pickItem();
  const guess = (picks: number[]) => picks as Side[];
  // 가가 내고, 나가 맞히며 자기 답도 고른다.
  const first = makeSheet(guessing(`p=${code(a)}`), guess([0, 1, 0, 1, 0]), b);
  const firstPath = sheetPath(slug, results, first, V);
  assert.match(firstPath, /^\/t\/sample\/r\/r4\?s=[2-9a-z]{11}$/);
  const s1 = firstPath.split("s=")[1];
  // 가가 받아서 이어 맞힌다. 저장소가 비었어도 채점표만으로 이어진다.
  for (const device of [EMPTY, { quizzes: [code(a)], sheets: [] }]) {
    const challenge = guessing(`s=${s1}`, device);
    assert.deepEqual(challenge.quiz, b);
    assert.deepEqual(challenge.mine, a);
    assert.equal(challenge.back, 4);
    const second = decodeSheet(encodeSheet(makeSheet(challenge, guess([1, 1, 1, 1, 1])), V), V)!;
    assert.equal(countHits(second), 3);
    assert.equal(second.back, 4);
    assert.deepEqual(second.mine, a);
  }
});

test("쿼리가 없으면 고르기, 코드가 비었거나 깨졌으면 broken이다", () => {
  assert.equal(view("").name, "pick");
  assert.equal(view("q=3").name, "pick");
  for (const query of ["p=", "s=", "p=abc", `p=${code(a)}x`, `s=${code(a)}`, `p=${encodeQuiz(a, V + 1)}`]) {
    assert.equal(view(query).name, "broken", query);
  }
  // 친구 답이 안 담긴 채점표로는 맞힐 수 없다.
  assert.equal(view(`s=${encodeSheet({ quiz: a, guesses: b.picks }, V)}`).name, "broken");
});

test("내가 낸 문제는 보내기 화면, 이 기기를 건네받은 친구는 맞히기 화면이다", () => {
  const device = { quizzes: [code(b), code(a)], sheets: [] };
  assert.equal(view(`p=${code(a)}`, device).name, "send");
  const here = guessing(`p=${code(a)}&here`, device);
  assert.equal(here.here, true);
  assert.equal(here.mine, undefined, "기기 주인의 답을 친구 답으로 쓰지 않는다");
});

test("이미 고른 내 답은 다시 묻지 않고, 이미 맞힌 문제는 채점표로 잇는다", () => {
  const sheet = encodeSheet({ quiz: a, guesses: b.picks }, V);
  assert.deepEqual(guessing(`p=${code(a)}`, { quizzes: [code(b)], sheets: [] }).mine, b);
  const found = view(`p=${code(a)}`, { quizzes: [], sheets: ["깨진 값", sheet] });
  assert.equal(found.name === "guess" && found.done, sheet);
  assert.equal(sheetRole(sheet, { quizzes: [], sheets: [sheet] }), "guesser");
  assert.equal(sheetRole(sheet, EMPTY), "owner");
});

test("단체방의 다른 사람이 채점표를 이어 받으면 자기 답만 쓰고 점수를 잇지 않는다", () => {
  const c: Quiz = { picks: [1, 1, 1, 1, 1], salt: 5 };
  const challenge = guessing(`s=${encodeSheet({ quiz: a, guesses: b.picks, mine: b }, V)}`, { quizzes: [code(c)], sheets: [] });
  assert.deepEqual(challenge.mine, c);
  assert.equal(challenge.back, undefined);
});

test("같은 답으로 다시 내면 링크가 그대로고, 다르면 새 무늬를 쓴다", () => {
  const device = { quizzes: [code(a)], sheets: [] };
  assert.deepEqual(makeQuiz(a.picks, device, V), a);
  assert.deepEqual(makeQuiz(b.picks, device, V, () => 0.5), { picks: b.picks, salt: 465 });
  assert.equal(makeQuiz(b.picks, device, V, () => 0.999999).salt, 929);
});

test("보내는 말은 점수와 다음에 할 일을 담는다", () => {
  const all = { quiz: a, guesses: a.picks };
  assert.equal(sheetMessage(all), "나 5개 다 맞혔어. 채점표 봐");
  assert.equal(sheetMessage({ ...all, mine: b }), "나 5개 다 맞혔어. 이번엔 네가 내 답 맞혀 봐");
  assert.equal(sheetMessage({ ...all, mine: b, back: 2 }), "너는 2개, 나는 5개 맞혔어. 채점표 봐");
  assert.equal(sheetMessage({ quiz: a, guesses: a.picks.map((side) => (1 - side) as Side) }), "나 하나도 못 맞혔어. 채점표 봐");
});

// Node에는 localStorage가 없으니 저장소가 막힌 브라우저와 같다.
test("기기 기록은 새것부터 20개까지 두고 깨진 값은 버린다", () => {
  let calls = 0;
  const unsubscribe = subscribeDevice(() => calls++);
  for (let i = 0; i < 25; i++) remember("x", "quizzes", `c${i}`);
  remember("x", "quizzes", "c20");
  remember("x", "sheets", "s1");
  const device = parseDevice(readDevice("x"));
  assert.equal(device.quizzes.length, 20);
  assert.deepEqual(device.quizzes.slice(0, 3), ["c20", "c24", "c23"]);
  assert.deepEqual(device.sheets, ["s1"]);
  assert.equal(calls, 27);
  unsubscribe();
  for (const raw of [null, "{", "3", '{"quizzes":"a","sheets":[1]}']) assert.deepEqual(parseDevice(raw), EMPTY);
});

test("보관함에서 연 결과에는 그 점수가 나온 가장 새 채점표를 붙인다", () => {
  const { results } = pickItem();
  const sheet = (guesses: number[]) => encodeSheet({ quiz: a, guesses: guesses as Side[] }, V);
  const [all, newer, older] = [sheet([0, 1, 0, 1, 1]), sheet([1, 1, 0, 1, 1]), sheet([0, 0, 0, 1, 1])];
  const device = { quizzes: [], sheets: ["깨진 코드", newer, all, older] };
  assert.equal(sheetFor("r4", results, device, V), newer);
  assert.equal(sheetFor("r5", results, device, V), all);
  assert.equal(sheetFor("r0", results, device, V), undefined);
  assert.equal(sheetFor("r5", results, device, V + 1), undefined, "문항이 바뀐 뒤");
});
