import assert from "node:assert/strict";
import { test } from "node:test";
import { subjectParticle } from "../components/tests/korean.ts";

test("받침이 있으면 이, 없으면 가", () => {
  assert.equal(subjectParticle("숏폼 무한루프형"), "이");
  assert.equal(subjectParticle("회의 3분 현타"), "가");
  assert.equal(subjectParticle("퇴근 5분 전 "), "이");
});

test("한글로 끝나지 않으면 이(가)", () => {
  assert.equal(subjectParticle("MBTI"), "이(가)");
  assert.equal(subjectParticle("2027"), "이(가)");
  assert.equal(subjectParticle(""), "이(가)");
});
