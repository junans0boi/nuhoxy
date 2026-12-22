import assert from "node:assert/strict";
import { test } from "node:test";
import { examGrade, examResult, examScore, levelPoints, levelReason, levelResult, stageFor, typeReason, typeResult } from "../lib/content/score.ts";
import { examItem, levelItem, typeItem } from "./fixtures.ts";

const all = (choice: number, length = 10) => Array<number>(length).fill(choice);

test("단계는 min부터 시작한다", () => {
  const stages = [{ min: 0 }, { min: 10 }, { min: 14 }];
  assert.deepEqual([0, 9, 10, 13, 14, 99].map((score) => stageFor(stages, score).min), [0, 0, 10, 10, 14, 14]);
});

test("level: 점수를 더해 단계를 고른다", () => {
  const item = levelItem();
  assert.equal(levelPoints(item, all(2)), 20);
  assert.deepEqual([0, 1, 2, 3].map((choice) => levelResult(item, all(choice))), ["r0", "r1", "r3", "r4"]);
});

test("level: 가운데 단계의 이유는 극단이 아니라 내 평균에 가까운 답이다", () => {
  const item = levelItem();
  const total = item.results[2].min;
  const answers = all(0);
  // 0점과 3점으로 가운데 점수를 만들고 2점 하나를 섞는다.
  answers[9] = 2;
  for (let i = 0; levelPoints(item, answers) < total; i++) answers[i] = 3;
  assert.equal(levelResult(item, answers), item.results[2].key);
  assert.deepEqual(levelReason(item, answers), { question: "10번째 장면", choice: "보기 2" });
});

test("level: 이유는 결과 쪽으로 가장 멀리 간 답이다", () => {
  const item = levelItem();
  const high = all(2);
  high[6] = 3;
  assert.deepEqual(levelReason(item, high), { question: "7번째 장면", choice: "보기 3" });
  const low = all(1);
  low[4] = 0;
  assert.deepEqual(levelReason(item, low), { question: "5번째 장면", choice: "보기 0" });
});

test("type: 가중치 합이 큰 결과, 동점이면 앞에 있는 결과", () => {
  const item = typeItem();
  const question = (weights: Record<string, number>[]) => ({ text: "장면", choices: weights.map((w, i) => ({ text: `${i}`, weights: w })) });
  const small = { ...item, questions: [question([{ r3: 2 }, { r1: 2 }]), question([{ r1: 2 }, { r3: 1, r5: 2 }])] };
  assert.equal(typeResult(small, [0, 0]), "r1", "r1과 r3이 2점씩");
  assert.equal(typeResult(small, [0, 1]), "r3");
  assert.deepEqual(typeReason(small, [0, 1]), { question: "장면", choice: "0" });
});

test("exam: 맞힌 개수", () => {
  const item = examItem();
  assert.equal(examScore(item, item.questions.map((question) => question.answer)), 12);
  assert.equal(examScore(item, all(0, 12)), 3);
  assert.equal(examScore(item, []), 0);
});

test("exam: 맞힌 개수가 등급이 되고, 1등급이 가장 높다", () => {
  const item = examItem();
  /** 앞에서부터 count개만 맞힌 답 */
  const correct = (count: number) => item.questions.map(({ answer }, i) => (i < count ? answer : (answer + 1) % 4));
  assert.deepEqual([0, 2, 3, 8, 9, 11, 12].map((count) => examResult(item, correct(count))), ["r0", "r0", "r1", "r2", "r3", "r3", "r4"]);
  assert.deepEqual(["r0", "r2", "r4"].map((key) => examGrade(item.results, key)), [5, 3, 1]);
});
