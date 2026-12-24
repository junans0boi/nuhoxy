import assert from "node:assert/strict";
import { test } from "node:test";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { countdownParts } from "../lib/home/countdown.ts";
import { caseFacts } from "../lib/home/facts.ts";

const countdown = (ms: number) => countdownParts(ms)?.map(({ value, unit }) => value + unit).join(" ") ?? null;

test("남은 시간: 날, 시간, 분, 초. 하루가 안 남으면 날을 빼고 지났으면 없다", () => {
  const [SECOND, HOUR, DAY] = [1000, 3_600_000, 86_400_000];
  assert.equal(countdown(6 * DAY + HOUR + 12 * 60 * SECOND + 40 * SECOND), "6일 01시간 12분 40초");
  assert.equal(countdown(DAY), "1일 00시간 00분 00초");
  assert.equal(countdown(DAY - SECOND), "23시간 59분 59초");
  assert.equal(countdown(1), "00시간 00분 01초", "0초로 보이면서 남아 있지 않게 올린다");
  assert.equal(countdown(0), null);
  assert.equal(countdown(-HOUR), null);
});

test("새 사건의 사실 칸은 실제 값만 적는다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  for (const item of items) {
    const [first, results] = caseFacts(item, []);
    assert.equal(first.value, "questions" in item ? `${item.questions.length}개` : "생일만", item.slug);
    assert.equal(results.value, `${item.results.length}가지`, item.slug);
  }
  const time = (...summary: string[]) => caseFacts(items[0], summary)[2]?.value;
  assert.equal(time("10문항", "1분"), "1분");
  assert.equal(time("총운부터 연애까지 10초"), "10초");
  assert.equal(time("10문항"), undefined, "모르면 뺀다");
});
