import assert from "node:assert/strict";
import { test } from "node:test";
import { c, q } from "../lib/tests/define.ts";
import { findAnswers, matchScore, pickResult, validateTest } from "../lib/tests/engine.ts";
import { answer, back, START } from "../lib/tests/progress.ts";
import type { Result, Test } from "../lib/tests/types.ts";

const result = (key: string): Result => ({
  key,
  title: key,
  description: "설명",
  punchline: "일침",
  shareText: "공유",
  color: "#C8FF00",
  emoji: "🙂",
});

const sample: Test = {
  slug: "sample",
  title: "제목",
  subtitle: "",
  status: "published",
  category: "심리",
  intro: "인트로",
  shareText: "공유",
  season: false,
  color: "#C8FF00",
  emoji: "🙂",
  questions: [q("1", c("a", "a"), c("b", "b")), q("2", c("a", "a"), c("b", "b", "a"))],
  results: [result("a"), result("b")],
};

test("보기의 가중치를 더해 최고점 결과를 고른다", () => {
  assert.equal(pickResult(sample, [0, 0]), "a");
  assert.equal(pickResult(sample, [1, 1]), "b");
});

test("동점은 결과 정의 순서", () => {
  const tie = { ...sample, questions: [q("1", c("a", "a"), c("b", "b")), q("2", c("a", "a"), c("b", "b"))] };
  assert.equal(pickResult(tie, [0, 1]), "a");
  assert.equal(pickResult({ ...tie, results: [result("b"), result("a")] }, [0, 1]), "b");
});

test("일치도는 1~10점", () => {
  assert.equal(matchScore(sample, [0, 0], "a"), 10);
  assert.equal(matchScore(sample, [1, 1], "a"), 3);
  assert.equal(matchScore(sample, [1, 0], "b"), 5);
  assert.equal(matchScore(sample, [], "b"), 1);
});

test("도달할 수 없는 결과를 찾아낸다", () => {
  assert.ok(findAnswers(sample, "b"));
  const broken = { ...sample, results: [...sample.results, result("never")] };
  assert.equal(findAnswers(broken, "never"), null);
  assert.deepEqual(validateTest(broken), ["나올 수 없는 결과: never"]);
});

test("콘텐츠 형식 오류를 알려 준다", () => {
  assert.deepEqual(validateTest(sample), []);
  assert.ok(validateTest({ ...sample, slug: "Bad Slug" }).length > 0);
  assert.ok(validateTest({ ...sample, questions: [q("1", c("a", "a"))] }).length > 0);
  assert.ok(validateTest({ ...sample, questions: [q("1", c("a", "x"), c("b", "b"))] }).length > 0);
});

test("연타해도 한 문항에 한 번만 답하고, 이전으로 돌아갈 수 있다", () => {
  const first = answer(START, 0, 1);
  assert.deepEqual(first, { index: 1, answers: [1] });
  assert.equal(answer(first, 0, 0), first);
  const previous = back(first);
  assert.deepEqual(previous, { index: 0, answers: [1] });
  assert.equal(back(previous), previous);
  assert.deepEqual(answer(previous, 0, 0), { index: 1, answers: [0] });
});
