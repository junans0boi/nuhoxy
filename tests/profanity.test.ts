import assert from "node:assert/strict";
import { test } from "node:test";
import { openDb } from "../lib/server/db.ts";
import { apiHandler, json, readJsonObject } from "../lib/server/http.ts";
import { assertClean, containsProfanity } from "../lib/server/profanity.ts";

test("욕설과 흔한 우회 표기를 잡는다", () => {
  const blocked = [
    "씨발", "시 발", "씨.발", "씨1발", "ㅅㅂ", "ㅅ ㅂ", "ㅆㅣ발", "병~신", "ㅄ", "개 새 끼",
    "존나 좋아", "FUCK", "ｆｕｃｋ", "f*u*c*k", "좆같네", "🖕",
    // 보이지 않지만 글자로 분류되는 채움 문자
    "씨\u3164발", "씨\u115F발", "씨\uFFA0발", "병\u1160신",
  ];
  for (const text of blocked) assert.ok(containsProfanity(text), text);
});

test("평범한 문장은 통과한다", () => {
  const allowed = [
    "메리 크리스마스! 올해도 고마웠어",
    "새끼손가락 걸고 약속",
    "미친 듯이 보고 싶었어",
    "다시 발견한 너의 매력",
    "역시 발표는 네가 최고",
    "아저씨 발 조심하세요",
    "모든 일의 시발점",
    "읽씹하지 마",
    "ㅋㅋㅋ ㅎㅎ",
    "2027년에도 부탁해 🎄",
  ];
  for (const text of allowed) assert.ok(!containsProfanity(text), text);
});

test("필터에 걸리면 400이고 저장하지 않는다", async () => {
  const db = openDb(":memory:");
  db.exec("CREATE TABLE notes (body TEXT)");
  const handler = apiHandler(async (request) => {
    const { body } = await readJsonObject(request);
    assertClean(String(body));
    db.prepare("INSERT INTO notes VALUES (?)").run(String(body));
    return json({ ok: true }, 201);
  });
  const send = (body: string) =>
    handler(
      new Request("http://localhost/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body }),
      }),
      undefined,
    );

  assert.equal((await send("씨발")).status, 400);
  assert.equal((await send("안녕")).status, 201);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notes").get()?.n, 1);
});
