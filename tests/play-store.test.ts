import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clearAnswers,
  parseAnswers,
  parseOutcome,
  readAnswers,
  readOutcome,
  saveAnswers,
  saveOutcome,
  subscribe,
} from "../lib/play/store.ts";

test("저장된 답은 콘텐츠와 맞는 데까지만 쓴다", () => {
  const counts = [4, 3, 2];
  assert.deepEqual(parseAnswers("[3,2,1]", counts), [3, 2, 1]);
  assert.deepEqual(parseAnswers("[3,2]", counts), [3, 2]);
  assert.deepEqual(parseAnswers("[3,3,1]", counts), [3], "보기 수가 줄었다");
  assert.deepEqual(parseAnswers("[1,1,1,1]", counts), [1, 1, 1], "문항 수가 줄었다");
  assert.deepEqual(parseAnswers('["1",null]', counts), []);
  for (const broken of [null, "", "{", "7", "null"]) assert.deepEqual(parseAnswers(broken, counts), []);
});

test("깨진 결과는 없는 것으로 본다", () => {
  assert.deepEqual(parseOutcome('{"key":"a","reason":{"question":"q","choice":"c"}}'), { key: "a", reason: { question: "q", choice: "c" } });
  assert.deepEqual(parseOutcome('{"key":"a","reason":{"question":1}}'), { key: "a" });
  for (const broken of [null, "{", '{"key":1}', "[]"]) assert.equal(parseOutcome(broken), null);
});

test("저장소가 막혀도 메모리로 이어지고, 바뀌면 알린다", () => {
  for (const name of ["sessionStorage", "localStorage"]) Object.defineProperty(globalThis, name, { value: undefined, configurable: true });
  let calls = 0;
  const unsubscribe = subscribe(() => calls++);
  saveAnswers("a", [1, 2]);
  saveOutcome("a", { key: "r1" });
  assert.equal(readAnswers("a"), "[1,2]");
  assert.equal(readAnswers("b"), null, "콘텐츠끼리 섞이지 않는다");
  clearAnswers("a");
  assert.equal(readAnswers("a"), null);
  assert.equal(parseOutcome(readOutcome("a"))?.key, "r1", "답을 지워도 결과는 남는다");
  assert.equal(calls, 4, "답, 결과, 보관함, 답 지우기");
  unsubscribe();
  saveAnswers("a", [0]);
  assert.equal(calls, 4);
});
