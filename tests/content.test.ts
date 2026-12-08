/** 모든 로컬 콘텐츠에 적용하는 검사. 테스트를 추가하면 자동으로 포함된다. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { findAnswers, pickResult, validateTest } from "../lib/tests/engine.ts";
import type { Test } from "../lib/tests/types.ts";

/** 재현 가능한 난수(mulberry32) */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 무작위로 답했을 때 결과별 비율 */
function simulate(content: Test, rounds: number): Map<string, number> {
  const next = random(20261208);
  const counts = new Map(content.results.map((result) => [result.key, 0]));
  for (let i = 0; i < rounds; i++) {
    const answers = content.questions.map((question) => Math.floor(next() * question.choices.length));
    const key = pickResult(content, answers);
    counts.set(key, counts.get(key)! + 1);
  }
  return new Map([...counts].map(([key, count]) => [key, count / rounds]));
}

test("slug가 겹치지 않는다", () => {
  const slugs = LOCAL_TESTS.map((content) => content.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

for (const content of LOCAL_TESTS) {
  test(`${content.slug}: 형식이 올바르다`, () => {
    assert.deepEqual(validateTest(content), []);
  });

  test(`${content.slug}: 모든 결과에 도달할 수 있다`, () => {
    for (const { key } of content.results) {
      const answers = findAnswers(content, key);
      assert.ok(answers, `${key}에 도달하는 답안이 없다`);
      assert.equal(answers.length, content.questions.length);
      assert.equal(pickResult(content, answers), key);
    }
  });

  test(`${content.slug}: 무작위 응답이 한 결과에 쏠리지 않는다`, (t) => {
    const shares = simulate(content, 40_000);
    const fair = 1 / content.results.length;
    t.diagnostic([...shares].map(([key, share]) => `${key} ${(share * 100).toFixed(1)}%`).join(", "));
    for (const [key, share] of shares) {
      assert.ok(share <= fair * 1.5, `${key}가 너무 많다: ${share}`);
      assert.ok(share >= fair * 0.5, `${key}가 너무 적다: ${share}`);
    }
  });
}
