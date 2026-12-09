import assert from "node:assert/strict";
import { test } from "node:test";
import { MINORITY_QUESTIONS } from "../content/minority.ts";
import { buildReport, type Choices, MIN_VOTES } from "../lib/minority/report.ts";
import { DAILY_VOTE_REQUESTS_PER_IP, handleVote } from "../lib/minority/vote.ts";
import { type Db, openDb } from "../lib/server/db.ts";
import { apiHandler } from "../lib/server/http.ts";

const first = MINORITY_QUESTIONS[0].id;
const all = (choice: 0 | 1): Choices => Object.fromEntries(MINORITY_QUESTIONS.map(({ id }) => [id, choice]));
const token = (n: number) => n.toString(16).padStart(32, "0");

function post(db: Db, body: unknown, ip = "203.0.113.7"): Promise<Response> {
  const request = new Request("http://localhost/api/minority", {
    method: "POST",
    headers: { "x-real-ip": ip, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return apiHandler((r) => handleVote(r, db))(request, undefined);
}

const total = (db: Db) => Number(db.prepare("SELECT SUM(count) AS n FROM minority_counts").get()?.n);

test("문항 id가 겹치지 않고 10문항이다", () => {
  assert.equal(MINORITY_QUESTIONS.length, 10);
  assert.equal(new Set(MINORITY_QUESTIONS.map(({ id }) => id)).size, 10);
});

test("30표 미만 문항은 비율 없이 지수에서 뺀다", () => {
  const empty = buildReport(all(0), new Map([[first, [MIN_VOTES - 1, 0]]]));
  assert.equal(empty.index, null);
  assert.deepEqual(empty.questions[0], { id: first, percent: null, minority: null });

  const second = MINORITY_QUESTIONS[1].id;
  const report = buildReport(all(0), new Map([
    [first, [10, 20]],
    [second, [20, 10]],
  ]));
  assert.deepEqual([report.eligible, report.minority, report.index], [2, 1, 50]);
  assert.deepEqual(report.questions[0], { id: first, percent: [33, 67], minority: true });
});

test("반반은 소수파가 아니고, 소수파는 50% 미만으로 보인다", () => {
  assert.equal(buildReport(all(0), new Map([[first, [15, 15]]])).minority, 0);
  const close = buildReport(all(0), new Map([[first, [199, 201]]]));
  assert.deepEqual(close.questions[0], { id: first, percent: [49, 51], minority: true });
});

test("같은 토큰은 동시에 여러 번 보내도 한 번만 센다", async () => {
  const db = openDb(":memory:");
  const responses = await Promise.all(
    Array.from({ length: 20 }, (_, i) => post(db, { token: token(1), answers: all(i % 2 ? 1 : 0) })),
  );
  const bodies = await Promise.all(responses.map((response) => response.json()));
  assert.deepEqual(bodies.map((body) => body.counted).sort((a, b) => b - a).slice(0, 2), [10, 0]);
  assert.equal(total(db), 10);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM minority_votes").get()?.n, 10);
});

test("다시 보내면 답을 바꾼 문항 수만 알려 주고 집계는 처음 답을 유지한다", async () => {
  const db = openDb(":memory:");
  await post(db, { token: token(1), answers: all(0) });
  const same = await (await post(db, { token: token(1), answers: all(0) })).json();
  assert.deepEqual([same.counted, same.changed], [0, 0]);
  const flipped = await (await post(db, { token: token(1), answers: { ...all(0), [first]: 1 } })).json();
  assert.deepEqual([flipped.counted, flipped.changed], [0, 1]);
  assert.equal(db.prepare("SELECT choice FROM minority_votes WHERE question = ?").get(first)?.choice, 0);
  assert.equal(total(db), 10);
});

test("30번째 표부터 비율을 알려 주고, 원문 토큰과 IP는 저장하지 않는다", async () => {
  const db = openDb(":memory:");
  let body;
  for (let i = 1; i <= MIN_VOTES; i++) {
    body = await (await post(db, { token: token(i), answers: all(0) })).json();
    assert.equal(body.index === null, i < MIN_VOTES, `${i}표`);
  }
  assert.deepEqual(body.questions[0].percent, [100, 0]);
  const stored = JSON.stringify([
    db.prepare("SELECT * FROM minority_votes").all(),
    db.prepare("SELECT * FROM rate_limits").all(),
  ]);
  assert.ok(!stored.includes(token(1)));
  assert.ok(!stored.includes("203.0.113.7"));
});

test("형식이 틀리면 400이고 아무것도 저장하지 않는다", async () => {
  const db = openDb(":memory:");
  const { [first]: removed, ...missing } = all(0);
  assert.equal(removed, 0);
  for (const body of [
    { token: "short", answers: all(0) },
    { token: token(1) },
    { token: token(1), answers: missing },
    { token: token(1), answers: { ...missing, unknown: 0 } },
    { token: token(1), answers: { ...all(0), [first]: 2 } },
    { token: token(1), answers: { ...all(0), extra: 0 } },
  ]) {
    assert.equal((await post(db, body)).status, 400, JSON.stringify(body));
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'minority_votes'").get()?.n, 0);
});

test("IP당 하루 상한을 넘으면 429이고 표가 늘지 않는다", async () => {
  const db = openDb(":memory:");
  for (let i = 1; i <= DAILY_VOTE_REQUESTS_PER_IP; i++) {
    assert.equal((await post(db, { token: token(i), answers: all(0) })).status, 200);
  }
  const before = total(db);
  assert.equal((await post(db, { token: token(9999), answers: all(0) })).status, 429);
  assert.equal(total(db), before);
  assert.equal((await post(db, { token: token(9999), answers: all(0) }, "203.0.113.8")).status, 200);
});
