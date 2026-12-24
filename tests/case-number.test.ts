import assert from "node:assert/strict";
import { test } from "node:test";
import { caseLabel, caseNumber } from "../lib/content/case-number.ts";
import { itemFiles } from "../lib/content/files.ts";
import type { Schedule } from "../lib/content/publish.ts";

const schedule: Schedule = { firstDay: "2026-12-23", first: ["a", "b"], weekly: ["c", null, "d"], fixed: { e: "2027-03-01T18:00:00+09:00" }, pins: [] };

test("첫 묶음, 주 1편, 못 박은 편 순서로 세고 쉬는 주는 건너뛴다", () => {
  assert.deepEqual(["a", "b", "c", "d", "e", "x"].map((slug) => caseNumber(slug, schedule)), [1, 2, 3, 4, 5, undefined]);
  assert.equal(caseLabel("d", schedule), "No.004");
  assert.equal(caseLabel("x", schedule), undefined);
});

test("지금 있는 편은 모두 번호가 다르다", () => {
  const numbers = itemFiles().map((file) => caseNumber(file.replace(/\.ts$/, "")));
  assert.ok(numbers.every((number) => number !== undefined));
  assert.equal(new Set(numbers).size, numbers.length);
});
