/** 화면에 그대로 보이는 트리 API 오류 문구 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { setup } from "./tree-helpers.ts";

test("글자 수 초과 문구는 '~은/는 N자까지'로 읽힌다", async () => {
  const t = setup();
  assert.equal((await t.createTree("가".repeat(11))).data.error.message, "닉네임은 10자까지 쓸 수 있어요.");

  const { id } = (await t.createTree()).data;
  const longBody = await t.writeLetter(id, { body: "가".repeat(201) });
  assert.equal(longBody.data.error.message, "편지는 200자까지 쓸 수 있어요.");
  assert.equal((await t.writeLetter(id, { body: "  " })).data.error.message, "편지를 적어 주세요.");
});
