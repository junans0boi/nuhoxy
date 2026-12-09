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

test("하루 제한과 트리당 상한은 트리 문구로 알리고 오류 코드는 그대로다", async () => {
  const t = setup();
  for (let i = 0; i < 3; i += 1) assert.equal((await t.createTree()).status, 201);
  const trees = await t.createTree();
  assert.equal(trees.status, 429);
  assert.equal(trees.data.error.code, "rate_limited");
  assert.match(trees.data.error.message, /^오늘은 이 인터넷 연결에서 트리를 더 만들 수 없어요\(하루 3개\)/);

  const { id } = (await t.createTree("주인", { ip: "203.0.113.9" })).data;
  for (let i = 0; i < 20; i += 1) assert.equal((await t.writeLetter(id)).status, 201);
  const letters = await t.writeLetter(id);
  assert.equal(letters.data.error.code, "rate_limited");
  assert.match(letters.data.error.message, /^오늘은 이 인터넷 연결에서 편지를 더 쓸 수 없어요\(하루 20통\)/);

  for (let i = 0; i < 30; i += 1) await t.writeLetter(id, {}, { ip: `198.51.100.${i}` });
  const full = await t.writeLetter(id, {}, { ip: "198.51.100.200" });
  assert.equal(full.data.error.code, "tree_full");
  assert.equal(full.data.error.message, "트리가 편지로 가득 찼어요. 한 트리에는 50통까지 달 수 있어요.");
});
