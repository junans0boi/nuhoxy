import assert from "node:assert/strict";
import { test } from "node:test";
import { sha256 } from "../lib/server/identity.ts";
import { AFTER, LAST_MOMENT, REVEAL, setup } from "./tree-helpers.ts";

async function withTree() {
  const t = setup();
  const { data } = await t.createTree();
  return { t, id: data.id as string, key: data.key as string };
}

test("편지를 달면 수정 토큰을 주고, 토큰과 IP는 해시만 저장한다", async () => {
  const { t, id } = await withTree();
  const { status, data } = await t.writeLetter(id);
  assert.equal(status, 201);
  assert.deepEqual(Object.keys(data).sort(), ["letterId", "token"]);

  const row = t.db.prepare("SELECT * FROM tree_letters").get()!;
  assert.equal(row.token_hash, sha256(data.token));
  assert.ok(!JSON.stringify(row).includes(data.token));
  assert.ok(!JSON.stringify(row).includes("203.0.113.1"));
});

test("작성자는 자기 토큰으로만 자기 편지를 본다", async () => {
  const { t, id, key } = await withTree();
  const mine = (await t.writeLetter(id, { nickname: "나", body: "내 편지\r\n둘째 줄" })).data;
  const other = (await t.writeLetter(id, { body: "남의 편지" })).data;

  const read = await t.readLetter(id, mine.letterId, { token: mine.token });
  assert.equal(read.status, 200);
  assert.equal(read.data.body, "내 편지\n둘째 줄");
  assert.deepEqual(Object.keys(read.data).sort(), ["body", "createdAt", "id", "nickname", "ornament"]);

  // 토큰 없음, 남의 토큰, 주인 키, 다른 트리는 모두 같은 404
  const otherTree = (await t.createTree()).data;
  const attempts = [
    await t.readLetter(id, other.letterId),
    await t.readLetter(id, other.letterId, { token: mine.token }),
    await t.readLetter(id, other.letterId, { token: key }),
    await t.readLetter(id, other.letterId, { key }),
    await t.readLetter(otherTree.id, mine.letterId, { token: mine.token }),
    await t.readLetter(id, "없는편지", { token: mine.token }),
  ];
  for (const attempt of attempts) {
    assert.equal(attempt.status, 404);
    assert.equal(attempt.text, attempts[0].text);
    assert.ok(!attempt.text.includes("남의 편지"));
  }
});

test("작성자는 공개 전까지 고치고 지울 수 있다", async () => {
  const { t, id } = await withTree();
  const { letterId, token } = (await t.writeLetter(id)).data;
  const next = { nickname: "코코", body: "고친 편지", ornament: "gift" };

  assert.equal((await t.updateLetter(id, letterId, { token: "x".repeat(43), body: next })).status, 404);
  assert.equal((await t.deleteLetter(id, letterId)).status, 404);
  assert.equal((await t.updateLetter(id, letterId, { token, body: { ...next, body: "씨발" } })).status, 400);

  t.at(LAST_MOMENT);
  assert.equal((await t.updateLetter(id, letterId, { token, body: next })).status, 200);
  assert.equal((await t.readLetter(id, letterId, { token })).data.body, "고친 편지");

  assert.equal((await t.deleteLetter(id, letterId, { token })).status, 200);
  assert.equal((await t.readLetter(id, letterId, { token })).status, 404);
});

test("공개 시각부터 작성·수정·삭제가 마감된다. 본인 조회는 된다", async () => {
  const { t, id } = await withTree();
  const { letterId, token } = (await t.writeLetter(id)).data;
  const next = { nickname: "코코", body: "늦은 수정", ornament: "gift" };
  for (const time of [REVEAL, AFTER]) {
    t.at(time);
    for (const result of [
      await t.writeLetter(id),
      await t.updateLetter(id, letterId, { token, body: next }),
      await t.deleteLetter(id, letterId, { token }),
    ]) {
      assert.equal(result.status, 403);
      assert.equal(result.data.error.code, "closed");
    }
    assert.equal((await t.readLetter(id, letterId, { token })).data.body, "메리 크리스마스");
  }
});

test("입력 검사: 길이, 장식, 욕설. 걸리면 저장하지 않고 몫도 쓰지 않는다", async () => {
  const { t, id } = await withTree();
  const cases = [
    { nickname: "" },
    { nickname: "가".repeat(11) },
    { body: " \n " },
    { body: "가".repeat(201) },
    { body: "이 병 신 아" },
    { nickname: "ㅅㅂ" },
    { ornament: "bomb" },
    { ornament: null },
  ];
  for (let i = 0; i < 3; i++) {
    for (const letter of cases) assert.equal((await t.writeLetter(id, letter)).status, 400, JSON.stringify(letter));
  }
  assert.equal(t.db.prepare("SELECT COUNT(*) AS n FROM tree_letters").get()?.n, 0);
  assert.equal((await t.writeLetter(id, { body: "가".repeat(200) })).status, 201);
  assert.equal((await t.writeLetter(id, { body: "🎄".repeat(200) })).status, 201);
  assert.equal((await t.writeLetter("없는트리")).status, 404);
});

test("IP당 하루 20통. 지워도 몫은 돌아오지 않는다", async () => {
  const { t, id } = await withTree();
  const first = (await t.writeLetter(id)).data;
  for (let i = 1; i < 20; i++) assert.equal((await t.writeLetter(id)).status, 201);
  await t.deleteLetter(id, first.letterId, { token: first.token });
  assert.equal((await t.writeLetter(id)).status, 429);
  assert.equal((await t.writeLetter(id, {}, { ip: "203.0.113.9" })).status, 201);
  t.at("2026-12-21T00:00:00+09:00");
  assert.equal((await t.writeLetter(id)).status, 201);
});

test("트리당 50통(숨김 포함). 동시에 요청해도 넘지 않는다", async () => {
  const { t, id } = await withTree();
  const results = await Promise.all(
    Array.from({ length: 70 }, (_, i) => t.writeLetter(id, {}, { ip: `198.51.100.${i}` })),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 50);
  assert.equal(results.filter((r) => r.data.error?.code === "tree_full").length, 20);
  t.db.exec("UPDATE tree_letters SET status = 'hidden'");
  assert.equal((await t.writeLetter(id, {}, { ip: "198.51.100.200" })).status, 409);
  assert.equal((await t.publicTree(id)).data.full, true);
});
