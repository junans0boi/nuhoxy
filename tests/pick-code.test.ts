import assert from "node:assert/strict";
import { test } from "node:test";
import { countHits, decodeQuiz, decodeSheet, encodeQuiz, encodeSheet, type Quiz, SALTS, type Sheet, type Side } from "../lib/pick/code.ts";

const LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";
const sides = (bits: number) => [16, 8, 4, 2, 1].map((bit) => (bits & bit ? 1 : 0) as Side);
const quiz = (bits: number, salt: number): Quiz => ({ picks: sides(bits), salt });
const ALL = Array.from({ length: 32 }, (_, bits) => bits);

test("문제 코드는 모든 답과 무늬에서 왕복하고 서로 겹치지 않는다", () => {
  const seen = new Set<string>();
  for (let salt = 0; salt < SALTS; salt++) {
    for (const bits of ALL) {
      const code = encodeQuiz(quiz(bits, salt), 1);
      assert.match(code, /^[2-9a-z]{6}$/);
      assert.deepEqual(decodeQuiz(code, 1), quiz(bits, salt));
      seen.add(code);
    }
  }
  assert.equal(seen.size, 32 * SALTS);
});

test("채점표 코드는 답이 있든 없든, 돌려준 점수가 있든 없든 왕복한다", () => {
  for (const bits of ALL) {
    for (const guess of ALL) {
      const base = { quiz: quiz(bits, (bits * 29 + guess) % SALTS), guesses: sides(guess) };
      const mine = quiz(guess ^ 9, (guess * 31 + bits) % SALTS);
      const sheets: Sheet[] = [base, { ...base, mine }, ...[0, 1, 2, 3, 4, 5].map((back) => ({ ...base, mine, back }))];
      for (const sheet of sheets) {
        const code = encodeSheet(sheet, 3);
        assert.equal(code.length, "mine" in sheet ? 11 : 8);
        assert.deepEqual(decodeSheet(code, 3), sheet);
      }
    }
  }
});

test("한 글자 오타, 이웃한 글자 뒤바뀜, 빠지거나 더해진 글자를 모두 잡는다", () => {
  const samples: [string, (code: string) => unknown][] = [];
  for (const bits of ALL) {
    const salt = (bits * 97) % SALTS;
    const guesses = sides(bits ^ 21);
    samples.push([encodeQuiz(quiz(bits, salt), 1), (code) => decodeQuiz(code, 1)]);
    samples.push([encodeSheet({ quiz: quiz(bits, salt), guesses }, 1), (code) => decodeSheet(code, 1)]);
    samples.push([encodeSheet({ quiz: quiz(bits, salt), guesses, mine: quiz(3, 400), back: 2 }, 1), (code) => decodeSheet(code, 1)]);
  }
  for (const [code, decode] of samples) {
    assert.notEqual(decode(code), null);
    for (let i = 0; i < code.length; i++) {
      for (const letter of `${LETTERS}0A가-`) {
        if (letter !== code[i]) assert.equal(decode(code.slice(0, i) + letter + code.slice(i + 1)), null, `${code} ${i} ${letter}`);
        assert.equal(decode(code.slice(0, i) + letter + code.slice(i)), null);
      }
      assert.equal(decode(code.slice(0, i) + code.slice(i + 1)), null);
      if (i > 0 && code[i] !== code[i - 1]) {
        assert.equal(decode(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1)), null);
      }
    }
  }
});

test("빈 코드, 다른 콘텐츠 버전, 문제와 채점표를 바꿔 넣은 코드는 null이다", () => {
  const p = encodeQuiz(quiz(5, 7), 1);
  const s = encodeSheet({ quiz: quiz(5, 7), guesses: sides(1) }, 1);
  for (const code of [null, undefined, "", " ", p + p, "null", "가나다라마바"]) {
    assert.equal(decodeQuiz(code, 1), null);
    assert.equal(decodeSheet(code, 1), null);
  }
  assert.equal(decodeQuiz(p, 2), null);
  assert.equal(decodeSheet(s, 2), null);
  assert.equal(decodeQuiz(s, 1), null);
  assert.equal(decodeSheet(p, 1), null);
});

test("답이 하나만 달라도, 무늬만 달라도 주소가 크게 달라 보인다", () => {
  const differs = (a: string, b: string) => [...a].filter((letter, i) => letter !== b[i]).length;
  let total = 0;
  for (const bits of ALL) total += differs(encodeQuiz(quiz(bits, 100), 1), encodeQuiz(quiz(bits ^ 1, 100), 1));
  assert.ok(total / 32 >= 3, String(total / 32));
  assert.notEqual(encodeQuiz(quiz(0, 1), 1), encodeQuiz(quiz(0, 2), 1));
});

test("맞힌 개수를 센다", () => {
  assert.equal(countHits({ quiz: quiz(0b10110, 0), guesses: sides(0b10011) }), 3);
  assert.equal(countHits({ quiz: quiz(0, 0), guesses: sides(31) }), 0);
  assert.equal(countHits({ quiz: quiz(9, 0), guesses: sides(9) }), 5);
});
