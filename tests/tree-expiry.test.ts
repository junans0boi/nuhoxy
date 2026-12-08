import assert from "node:assert/strict";
import { test } from "node:test";
import { openDb } from "../lib/server/db.ts";
import { treeTimes } from "../lib/server/tree-config.ts";
import { purgeExpired } from "../lib/server/tree-store.ts";
import { AFTER, DELETED, setup } from "./tree-helpers.ts";

const count = (db: ReturnType<typeof openDb>, table: string) =>
  Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n);

async function seeded() {
  const t = setup();
  const { id, key } = (await t.createTree()).data;
  const { letterId, token } = (await t.writeLetter(id)).data;
  await t.writeLetter(id);
  t.at(AFTER);
  await t.reportLetter(id, letterId, key);
  return { t, id: id as string, key: key as string, letterId: letterId as string, token: token as string };
}

test("삭제 시각 직전까지는 남아 있다", async () => {
  const { t, id, key } = await seeded();
  t.at("2027-01-30T23:59:59+09:00");
  assert.equal((await t.ownerTree(id, key)).status, 200);
  assert.equal(purgeExpired(t.db, new Date("2027-01-30T23:59:59+09:00"), treeTimes({})), null);
  assert.equal(count(t.db, "tree_letters"), 2);
});

test("삭제 시각 이후의 첫 요청이 트리·편지·신고 기록을 지우고, 모든 API는 410", async () => {
  const { t, id, key, letterId, token } = await seeded();
  t.at(DELETED);
  const responses = [
    await t.ownerTree(id, key),
    await t.publicTree(id),
    await t.readLetter(id, letterId, { token }),
    await t.createTree(),
    await t.writeLetter(id),
    await t.updateLetter(id, letterId, { token, body: {} }),
    await t.deleteLetter(id, letterId, { token }),
    await t.reportLetter(id, letterId, key),
  ];
  for (const response of responses) {
    assert.equal(response.status, 410, response.text);
    assert.equal(response.data.error.code, "expired");
    assert.ok(!response.text.includes("메리 크리스마스"));
  }
  for (const table of ["tree_trees", "tree_letters", "reports"]) assert.equal(count(t.db, table), 0, table);
});

test("요청 없이도 직접 정리할 수 있다", async () => {
  const { t } = await seeded();
  assert.deepEqual(purgeExpired(t.db, new Date(DELETED), treeTimes({})), { trees: 1, letters: 2 });
  assert.deepEqual(purgeExpired(t.db, new Date(DELETED), treeTimes({})), { trees: 0, letters: 0 });
  for (const table of ["tree_trees", "tree_letters", "reports"]) assert.equal(count(t.db, table), 0, table);
});
