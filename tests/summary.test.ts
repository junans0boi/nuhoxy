import assert from "node:assert/strict";
import { test } from "node:test";
import { summarize, summarizeSpicy } from "../lib/analytics/summary.ts";

const row = (slug: string, event: string, count: number) => ({ slug, event, count });

test("콘텐츠별 합과 비율, 끝에 합계", () => {
  const table = summarize(
    [
      row("few", "start", 2),
      row("many", "daily_visit", 30),
      row("many", "return_visit", 12),
      row("many", "pageview", 50),
      row("many", "start", 6),
      row("many", "start", 4),
      row("many", "complete", 8),
      row("many", "save", 1),
      row("many", "share", 3),
      row("many", "friend_visit", 4),
      row("many", "friend_start", 2),
      row("many", "vs_view", 5),
      row("many", "vs_complete", 2),
    ],
    ({ slug }) => slug,
  );
  assert.deepEqual(Object.keys(table), ["many", "few", "합계"]);
  assert.deepEqual(table.many, {
    접속자: 30,
    "다시 온": 12,
    방문: 50,
    시작: 10,
    완료: 8,
    저장: 1,
    공유: 3,
    "친구 방문": 4,
    "친구 시작": 2,
    "대결 봄": 5,
    "대결 끝": 2,
    "다시 온÷접속자": "40%",
    "완료÷시작": "80%",
    "저장+공유÷완료": "50%",
    "친구 시작÷완료": "25%",
    "대결 끝÷대결 봄": "40%",
  });
  assert.equal(table.few["저장+공유÷완료"], "-");
  assert.equal(table["합계"]["시작"], 12);
});

test("매운맛 칸: 연 콘텐츠만, 매운맛을 고른 채 한 저장·공유와 나머지", () => {
  const rows = [
    row("hot", "complete", 20),
    row("hot", "spicy_open", 10),
    row("hot", "save", 5),
    row("hot", "spicy_save", 3),
    row("hot", "share", 4),
    row("hot", "spicy_share", 1),
    row("warm", "complete", 4),
    row("warm", "spicy_open", 12),
    row("mild", "complete", 9),
    row("mild", "save", 2),
  ];
  const table = summarizeSpicy(rows, ({ slug }) => slug);
  assert.deepEqual(Object.keys(table), ["warm", "hot", "합계"]);
  assert.deepEqual(table.hot, {
    완료: 20,
    "매운맛 연": 10,
    "매운맛 저장": 3,
    "매운맛 공유": 1,
    "순한맛 저장+공유": 5,
    "매운맛 연÷완료": "50%",
    "매운맛 저장+공유÷연": "40%",
  });
  // 합계는 매운맛을 연 콘텐츠끼리만 더한다.
  assert.equal(table["합계"]["완료"], 24);
  assert.deepEqual(summarizeSpicy([row("mild", "complete", 9)], ({ slug }) => slug), {});
  // 매운맛 이벤트는 위 표에 칸을 늘리지 않는다.
  assert.ok(!Object.keys(summarize(rows, ({ slug }) => slug).hot).some((name) => name.includes("매운맛")));
});
