import assert from "node:assert/strict";
import { test } from "node:test";
import { kstDate } from "../lib/time.ts";

test("KST 자정에 날짜가 바뀐다", () => {
  assert.equal(kstDate(new Date("2026-12-24T14:59:59.999Z")), "2026-12-24");
  assert.equal(kstDate(new Date("2026-12-24T15:00:00.000Z")), "2026-12-25");
});
