import assert from "node:assert/strict";
import { test } from "node:test";
import { listOpenReports } from "../lib/server/reports.ts";
import { AFTER, BEFORE, LAST_MOMENT, REVEAL, setup } from "./tree-helpers.ts";

async function withLetters() {
  const t = setup();
  const { id, key } = (await t.createTree()).data;
  const bad = (await t.writeLetter(id, { body: "신고할 편지" })).data;
  const good = (await t.writeLetter(id, { body: "좋은 편지" })).data;
  return { t, id: id as string, key: key as string, bad, good };
}

test("공개 전에는 주인도 신고할 수 없다", async () => {
  const { t, id, key, bad } = await withLetters();
  for (const time of [BEFORE, LAST_MOMENT]) {
    t.at(time);
    const response = await t.reportLetter(id, bad.letterId, key);
    assert.equal(response.status, 403);
    assert.equal(response.data.error.code, "not_open");
  }
  assert.equal(listOpenReports(t.db).length, 0);
});

test("주인만 신고할 수 있다", async () => {
  const { t, id, bad } = await withLetters();
  t.at(AFTER);
  const otherTree = (await (async () => {
    t.at(BEFORE);
    const created = await t.createTree();
    t.at(AFTER);
    return created;
  })()).data;
  for (const wrong of [undefined, bad.token, otherTree.key]) {
    assert.equal((await t.reportLetter(id, bad.letterId, wrong)).status, 404);
  }
  // 남의 트리 키로는 이 트리의 편지를 숨길 수 없다.
  assert.equal((await t.reportLetter(otherTree.id, bad.letterId, otherTree.key)).status, 404);
  assert.equal(listOpenReports(t.db).length, 0);
});

test("신고하면 바로 숨기고 운영자 목록에 올린다", async () => {
  const { t, id, key, bad, good } = await withLetters();
  t.at(REVEAL);
  assert.equal((await t.reportLetter(id, bad.letterId, key)).status, 200);
  assert.equal((await t.reportLetter(id, bad.letterId, key)).status, 200, "다시 눌러도 된다");

  const owner = await t.ownerTree(id, key);
  assert.equal(owner.data.count, 1);
  assert.deepEqual(
    owner.data.letters.map((letter: { id: string }) => letter.id),
    [good.letterId],
  );
  assert.ok(!owner.text.includes("신고할 편지"));
  assert.deepEqual(
    listOpenReports(t.db, "letter").map((report) => report.targetId),
    [bad.letterId],
  );
  assert.equal((await t.reportLetter(id, "없는편지", key)).status, 404);
});
