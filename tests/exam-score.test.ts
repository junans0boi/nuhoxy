import assert from "node:assert/strict";
import { test } from "node:test";
import { examResult, stageFor } from "../lib/content/score.ts";
import { parseScore, scoreLabel, scoreRange } from "../lib/play/exam.ts";
import { examItem } from "./fixtures.ts";

const item = examItem();

test("등급마다의 범위가 모든 점수를 한 번씩 덮는다", () => {
  for (let score = 0; score <= item.questions.length; score++) {
    const fits = item.results.filter(({ key }) => parseScore(String(score), scoreRange(item, key)) === score);
    assert.deepEqual(fits, [stageFor(item.results, score)], String(score));
  }
  const all = item.questions.map((question) => question.answer);
  assert.equal(examResult(item, all), "r4");
  assert.deepEqual(scoreRange(item, "r4"), { total: 12, from: 12, to: 12 });
});

test("링크의 개수는 등급과 맞는 숫자일 때만 쓴다", () => {
  const range = scoreRange(item, "r1");
  assert.equal(parseScore("5", range), 5);
  for (const raw of [null, "", "6", "2", "-3", "4.5", " 4", "04a", "1e1", "0004", "네 개"]) assert.equal(parseScore(raw, range), undefined, String(raw));
  assert.equal(scoreLabel(15, 13), "15문항 중 13개 맞힘");
});
