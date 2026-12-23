import assert from "node:assert/strict";
import { test } from "node:test";
import { keepQuotes } from "../lib/design/text.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";

const J = "\u2060";

test("따옴표에 붙은 조사와 말이 따로 끊기지 않게 잇는다", () => {
  assert.equal(keepQuotes("‘그린그린’과 ‘레드레드’를 잘못 쓴 사람은?"), `‘그린그린’${J}과 ‘레드레드’${J}를 잘못 쓴 사람은?`);
  assert.equal(keepQuotes("“넵”과 “넵.”의 차이"), `“넵”${J}과 “넵.”${J}의 차이`);
  assert.equal(keepQuotes("엄마가‘밥 먹어’라고"), `엄마가${J}‘밥 먹어’${J}라고`);
  // 띄어 쓴 자리와 이미 이은 자리는 그대로다.
  assert.equal(keepQuotes("‘영크크’ 소리를"), "‘영크크’ 소리를");
  assert.equal(keepQuotes(keepQuotes("‘가’를")), keepQuotes("‘가’를"));
});

test("모든 문항 제목에서 보이는 글자는 그대로다", async () => {
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    for (const question of ("questions" in item ? item.questions : []) as readonly { text: string }[]) {
      assert.equal(keepQuotes(question.text).replaceAll(J, ""), question.text);
    }
  }
});
