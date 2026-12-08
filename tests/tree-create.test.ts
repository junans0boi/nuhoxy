import assert from "node:assert/strict";
import { test } from "node:test";
import { sha256 } from "../lib/server/identity.ts";
import { LAST_MOMENT, REVEAL, setup } from "./tree-helpers.ts";

test("트리를 만들면 id와 비공개 키를 주고, 키는 해시만 저장한다", async () => {
  const t = setup();
  const { status, data } = await t.createTree("  산타  ");
  assert.equal(status, 201);
  assert.match(data.id, /^[\w-]{12}$/);
  assert.match(data.key, /^[\w-]{43}$/);

  const rows = t.db.prepare("SELECT * FROM tree_trees").all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].owner_nickname, "산타");
  assert.equal(rows[0].key_hash, sha256(data.key));
  assert.ok(!JSON.stringify(rows).includes(data.key));

  const info = await t.publicTree(data.id);
  assert.deepEqual(info.data, { ownerNickname: "산타", closed: false, full: false });
  assert.equal((await t.publicTree("없는트리")).status, 404);
});

test("닉네임 검사: 빈 값, 보이지 않는 글자, 10자 초과, 욕설, 형식", async () => {
  const t = setup();
  for (const nickname of ["", "   ", "​​", "가".repeat(11)]) {
    const result = await t.createTree(nickname);
    assert.equal(result.status, 400, JSON.stringify(nickname));
  }
  assert.equal((await t.createTree("씨 발")).data.error.code, "profanity");
  assert.equal((await t.createTree("", { body: { nickname: 3 } })).status, 400);
  assert.equal((await t.createTree("", { body: { nickname: "가".repeat(3000) } })).status, 413);
  assert.equal((await t.createTree("🎄".repeat(10))).status, 201, "이모지도 한 글자");
});

test("IP당 하루(KST) 3개. 실패한 요청은 몫을 쓰지 않는다", async () => {
  const t = setup();
  await t.createTree("");
  for (let i = 0; i < 3; i++) assert.equal((await t.createTree()).status, 201);
  assert.equal((await t.createTree()).status, 429);
  assert.equal((await t.createTree("산타", { ip: "203.0.113.2" })).status, 201);
  t.at("2026-12-21T00:00:00+09:00");
  assert.equal((await t.createTree()).status, 201);
});

test("공개 시각부터 트리를 만들 수 없다", async () => {
  const t = setup();
  t.at(LAST_MOMENT);
  const { data } = await t.createTree();
  assert.ok(data.id);
  t.at(REVEAL);
  const late = await t.createTree();
  assert.equal(late.status, 403);
  assert.equal(late.data.error.code, "closed");
  assert.equal((await t.publicTree(data.id)).data.closed, true);
});
