import assert from "node:assert/strict";
import { test } from "node:test";
import { treeTimes } from "../lib/server/tree-config.ts";

test("기본 공개·삭제 시각은 KST 12/25 0시와 1/31 0시", () => {
  const { revealAt, deleteAt } = treeTimes({});
  assert.equal(revealAt.toISOString(), "2026-12-24T15:00:00.000Z");
  assert.equal(deleteAt.toISOString(), "2027-01-30T15:00:00.000Z");
});

test("환경변수로 바꿀 수 있다", () => {
  const { revealAt } = treeTimes({ TREE_REVEAL_AT: "2026-12-10T12:00:00+09:00" });
  assert.equal(revealAt.toISOString(), "2026-12-10T03:00:00.000Z");
});

test("잘못된 설정은 기본값으로 넘어가지 않고 실패한다", () => {
  for (const value of ["내일", "2026-12-25", "2026-12-25T00:00:00", "2026-13-45T00:00:00+09:00"]) {
    assert.throws(() => treeTimes({ TREE_REVEAL_AT: value }), /TREE_REVEAL_AT/, value);
  }
  assert.throws(() => treeTimes({ TREE_DELETE_AT: "2026-12-01T00:00:00+09:00" }), /TREE_DELETE_AT/);
});
