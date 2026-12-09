import assert from "node:assert/strict";
import { test } from "node:test";
import { isRetryable, TreeError } from "../lib/tree/client.ts";

test("다시 시도 버튼은 연결·서버 문제에만 보인다", () => {
  assert.equal(isRetryable(new TreeError(0, "network", "")), true);
  assert.equal(isRetryable(new TreeError(500, "internal", "")), true);
  assert.equal(isRetryable(new TreeError(429, "rate_limited", "")), true);
  assert.equal(isRetryable(new Error("?")), true);
  // 없는 트리, 틀린 키, 삭제된 트리는 다시 눌러도 같다.
  assert.equal(isRetryable(new TreeError(404, "not_found", "")), false);
  assert.equal(isRetryable(new TreeError(410, "expired", "")), false);
});
