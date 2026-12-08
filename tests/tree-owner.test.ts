import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { AFTER, BEFORE, LAST_MOMENT, REVEAL, setup } from "./tree-helpers.ts";

const SECRET = { nickname: "비밀친구", body: "절대로새면안되는본문", ornament: "sock" };
const LEAKS = [SECRET.nickname, SECRET.body, SECRET.ornament, "🧦"];

async function withLetter() {
  const t = setup();
  const { id, key } = (await t.createTree()).data;
  const letter = (await t.writeLetter(id, SECRET)).data;
  return { t, id: id as string, key: key as string, ...(letter as { letterId: string; token: string }) };
}

test("공개 전 주인 응답에는 편지 수만 담긴다", async () => {
  const { t, id, key } = await withLetter();
  for (const time of [BEFORE, LAST_MOMENT]) {
    t.at(time);
    const { status, data } = await t.ownerTree(id, key);
    assert.equal(status, 200);
    assert.deepEqual(Object.keys(data).sort(), ["count", "opensInMs", "ownerNickname", "revealed"]);
    assert.equal(data.revealed, false);
    assert.equal(data.count, 1);
    assert.equal(data.opensInMs, Date.parse(REVEAL) - Date.parse(time));
  }
});

test("공개 전에는 어떤 API 응답에도 편지 내용이 없다(작성자 본인 조회 제외)", async () => {
  const { t, id, key, letterId, token } = await withLetter();
  t.at(LAST_MOMENT);
  const other = (await t.writeLetter(id, {}, { ip: "203.0.113.7" })).data;
  const responses = [
    await t.publicTree(id),
    await t.ownerTree(id, key),
    await t.ownerTree(id),
    await t.ownerTree(id, token),
    await t.readLetter(id, letterId),
    await t.readLetter(id, letterId, { key }),
    await t.readLetter(id, letterId, { token: key }),
    await t.readLetter(id, letterId, { token: other.token }),
    await t.updateLetter(id, letterId, { token: other.token, body: SECRET }),
    await t.updateLetter(id, letterId, { body: {} }),
    await t.deleteLetter(id, letterId, { key }),
    await t.writeLetter(id, { body: "" }),
    await t.reportLetter(id, letterId, key),
    await t.reportLetter(id, letterId),
  ];
  for (const response of responses) {
    for (const leak of LEAKS) assert.ok(!response.text.includes(leak), `${leak} → ${response.text}`);
  }
});

test("공개 시각부터 주인은 편지를 읽는다", async () => {
  const { t, id, key, letterId } = await withLetter();
  for (const time of [REVEAL, AFTER]) {
    t.at(time);
    const { data } = await t.ownerTree(id, key);
    assert.equal(data.revealed, true);
    assert.equal(data.count, 1);
    assert.deepEqual(Object.keys(data.letters[0]).sort(), ["body", "createdAt", "id", "nickname", "ornament"]);
    assert.equal(data.letters[0].id, letterId);
    assert.equal(data.letters[0].body, SECRET.body);
  }
});

test("비공개 키 없이는 공개 전·후 모두 주인 데이터에 접근할 수 없다", async () => {
  const { t, id, key, token } = await withLetter();
  const otherKey = (await t.createTree()).data.key;
  for (const time of [BEFORE, AFTER]) {
    t.at(time);
    const missing = await t.ownerTree("없는트리", key);
    for (const wrong of [undefined, "", otherKey, token, key.slice(0, -1), `${key}a`]) {
      const response = await t.ownerTree(id, wrong);
      assert.equal(response.status, 404, String(wrong));
      assert.equal(response.text, missing.text, "트리가 있는지 구별되지 않는다");
    }
  }
});

test("공개 시각 설정이 잘못되면 500이고 내용이 나가지 않는다", async () => {
  const { t, id, key } = await withLetter();
  process.env.TREE_REVEAL_AT = "아무 때나";
  const original = console.error;
  console.error = () => {};
  try {
    const response = await t.ownerTree(id, key);
    assert.equal(response.status, 500);
    assert.ok(!response.text.includes(SECRET.body));
  } finally {
    console.error = original;
    delete process.env.TREE_REVEAL_AT;
  }
});

test("트리 페이지·컴포넌트는 서버에서 DB를 읽지 않는다(RSC 페이로드에 편지가 실릴 수 없다)", () => {
  for (const dir of ["app/tree", "components/tree"]) {
    let files: string[] = [];
    try {
      files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name));
    } catch {
      continue;
    }
    for (const name of files) {
      const source = readFileSync(`${dir}/${name}`, "utf8");
      assert.doesNotMatch(source, /lib\/server\/(db|tree-store|tree-api)/, name);
    }
  }
});
