import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { cleanFeedback, feedbackLength, HONEYPOT } from "../lib/feedback.ts";
import { openDb } from "../lib/server/db.ts";
import { feedbackHandler, kstDateTime, parseFeedback, readFeedback, recordFeedback } from "../lib/server/feedback.ts";
import { windowIpLimit } from "../lib/server/rate-limit.ts";

const known = (slug: string) => slug === "dopamine";
const parse = (body: Record<string, unknown>) => parseFeedback(body, known);
const message = (body: Record<string, unknown>) => {
  try {
    parse(body);
  } catch (error) {
    return (error as Error & { status: number }).status === 400 ? (error as Error).message : "status";
  }
  return null;
};

const post = (body: unknown, ip = "203.0.113.7") =>
  new Request("http://localhost/api/feedback", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify(body),
  });

function setup() {
  const db = openDb(":memory:");
  const handler = feedbackHandler({ db: () => db, limit: windowIpLimit(5, 10 * 60 * 1000), known });
  return { db, send: (body: unknown, ip?: string) => handler(post(body, ip), undefined) };
}

test("종류, 길이, 테스트를 검사한다", () => {
  assert.deepEqual(parse({ kind: "idea", body: "알바 유형 테스트 해 주세요" }), {
    kind: "idea",
    slug: null,
    body: "알바 유형 테스트 해 주세요",
  });
  assert.equal(parse({ kind: "fix", slug: "dopamine", body: "3번 문항 오타" }).slug, "dopamine");
  assert.equal(parse({ kind: "other", slug: "", body: "재밌어요!!" }).slug, null);

  assert.match(message({ body: "다섯 글자 넘음" }) ?? "", /골라/);
  assert.match(message({ kind: "love", body: "다섯 글자 넘음" }) ?? "", /골라/);
  assert.match(message({ kind: "toString", body: "다섯 글자 넘음" }) ?? "", /골라/, "객체의 기본 속성은 종류가 아니다");
  assert.match(message({ kind: "idea" }) ?? "", /적어/);
  assert.match(message({ kind: "idea", body: "    짧음 \n " }) ?? "", /5자 이상/, "앞뒤 공백은 세지 않는다");
  assert.equal(message({ kind: "idea", body: "가".repeat(500) }), null);
  assert.match(message({ kind: "idea", body: "가".repeat(501) }) ?? "", /500자까지/);
  assert.equal(message({ kind: "idea", body: "🙂".repeat(500) }), null, "이모지를 둘로 세지 않는다");
  assert.match(message({ kind: "idea", slug: "nothing", body: "다섯 글자 넘음" }) ?? "", /없는 테스트/);
  assert.match(message({ kind: "idea", slug: "../etc", body: "다섯 글자 넘음" }) ?? "", /없는 테스트/);
  assert.match(message({ kind: "idea", slug: 3, body: "다섯 글자 넘음" }) ?? "", /테스트/);
});

test("제어 문자와 보이지 않는 서식 문자를 지우고 줄바꿈은 남긴다", () => {
  assert.equal(cleanFeedback("  첫 줄\r\n둘째\u0007 줄\u001b[31m\u202e거꾸로\u200b\n\n\n\n셋째\t끝  "), "첫 줄\n둘째 줄[31m거꾸로\n\n셋째 끝");
  assert.equal(cleanFeedback("한\u0000글"), "한글");
  assert.equal(cleanFeedback("👩\u200d💻"), "👩\u200d💻", "이모지를 잇는 ZWJ는 남긴다");
  assert.equal(cleanFeedback("\u1100\u1161"), "가", "자모로 나뉜 한글을 합친다");
  assert.equal(feedbackLength(cleanFeedback("\u0001\u0002\u0003\u0004가")), 1);
});

test("한국 시간으로 적는다", () => {
  assert.equal(kstDateTime(new Date("2026-12-23T15:04:05Z")), "2026-12-24 00:04:05");
});

test("보내면 종류, 테스트, 글, 시각만 저장하고 최근 것부터 읽는다", async () => {
  const { db, send } = setup();
  for (const [kind, slug] of [["idea", ""], ["fix", "dopamine"], ["other", undefined]]) {
    const response = await send({ kind, slug, body: `${kind} 의견입니다\u0007` });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  }
  const columns = db.prepare("SELECT name FROM pragma_table_info('feedback')").all().map((row) => row.name);
  assert.deepEqual(columns, ["id", "created_at", "kind", "slug", "body"], "IP나 브라우저 정보 칸이 없다");

  const { rows, counts } = readFeedback(db);
  assert.deepEqual(
    rows.map(({ kind, slug, body }) => [kind, slug, body]),
    [
      ["other", null, "other 의견입니다"],
      ["fix", "dopamine", "fix 의견입니다"],
      ["idea", null, "idea 의견입니다"],
    ],
  );
  assert.match(rows[0].createdAt, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.deepEqual(counts, { idea: 1, fix: 1, other: 1 });
});

test("since와 limit으로 좁힌다", () => {
  const db = openDb(":memory:");
  recordFeedback(db, { kind: "idea", slug: null, body: "어제 의견" }, new Date("2026-12-22T03:00:00Z"));
  recordFeedback(db, { kind: "fix", slug: null, body: "오늘 의견1" }, new Date("2026-12-22T15:00:00Z"));
  recordFeedback(db, { kind: "fix", slug: null, body: "오늘 의견2" }, new Date("2026-12-23T03:00:00Z"));
  const today = readFeedback(db, { since: "2026-12-23" });
  assert.deepEqual(today.rows.map((row) => row.body), ["오늘 의견2", "오늘 의견1"], "KST 자정 뒤부터");
  assert.deepEqual(today.counts, { fix: 2 });
  const last = readFeedback(db, { limit: 1 });
  assert.equal(last.rows.length, 1);
  assert.deepEqual(last.counts, { idea: 1, fix: 2 }, "개수는 limit과 상관없이 전체");
});

test("빈칸이 채워져 오면 성공처럼 답하고 저장하지 않는다", async () => {
  const { db, send } = setup();
  const response = await send({ kind: "idea", body: "광고 링크 https://spam.example", [HONEYPOT]: "https://spam.example" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal((await send({ [HONEYPOT]: "x" })).status, 200, "형식이 틀려도 같은 답");
  assert.equal(readFeedback(db).rows.length, 0);
  assert.equal((await send({ kind: "idea", body: "사람이 보낸 의견", [HONEYPOT]: "" })).status, 200, "빈 문자열은 사람");
  assert.equal(readFeedback(db).rows.length, 1);
});

test("틀린 입력은 한국어 메시지와 400, 저장하지 않는다", async () => {
  const { db, send } = setup();
  for (const body of [{}, { kind: "idea", body: "" }, { kind: "idea", body: "가".repeat(501) }, { kind: "idea", body: "괜찮은 의견", slug: "nope" }, []]) {
    const response = await send(body);
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 40));
    assert.match((await response.json()).error.message, /[가-힣]/);
  }
  assert.equal(readFeedback(db).rows.length, 0);
});

test("같은 IP에서 10분에 5개까지, 다른 IP와 10분 뒤는 따로", async () => {
  const { db, send } = setup();
  for (let i = 0; i < 5; i++) assert.equal((await send({ kind: "idea", body: `의견 ${i}번째입니다` })).status, 200);
  const sixth = await send({ kind: "idea", body: "여섯 번째 의견" });
  assert.equal(sixth.status, 429);
  assert.match((await sixth.json()).error.message, /10분 뒤/);
  assert.equal((await send({ kind: "idea", body: "다른 사람 의견" }, "198.51.100.1")).status, 200);
  assert.equal(readFeedback(db).rows.length, 6);

  const limit = windowIpLimit(1, 60_000, 2);
  const from = (ip: string) => new Request("http://localhost/", { headers: { "x-real-ip": ip } });
  const at = (ms: number) => new Date(Date.UTC(2026, 11, 23) + ms);
  limit(from("10.0.0.1"), at(0));
  assert.throws(() => limit(from("10.0.0.1"), at(59_999)));
  assert.doesNotThrow(() => limit(from("10.0.0.1"), at(60_000)), "창이 끝나면 다시 센다");
  limit(from("10.0.0.2"), at(60_000));
  limit(from("10.0.0.3"), at(60_000));
  assert.doesNotThrow(() => limit(from("10.0.0.1"), at(60_001)), "기억할 주소가 넘치면 오래된 것부터 잊는다");
});

test("npm run feedback이 임시 DATA_DIR의 의견을 보여 준다", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-feedback-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const env = { ...process.env, DATA_DIR: dir };
  const run = (...args: string[]) =>
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/feedback.ts", ...args], { env, encoding: "utf8", stdio: "pipe" });

  assert.match(run(), /받은 의견이 없습니다/);
  const db = openDb(path.join(dir, "metrics.db"));
  recordFeedback(db, { kind: "idea", slug: null, body: "예전 의견" }, new Date("2026-12-01T03:00:00Z"));
  recordFeedback(db, { kind: "fix", slug: "dopamine", body: "3번 문항\n오타가 있어요" }, new Date("2026-12-23T03:00:00Z"));
  db.close();

  const all = run();
  assert.match(all, /전체 2개/);
  assert.match(all, /#2 {2}2026-12-23 12:00:00 {2}고칠 점·틀린 곳 {2}\[dopamine\]\n {2}3번 문항\n {2}오타가 있어요/);
  assert.ok(all.indexOf("#2") < all.indexOf("#1"), "최근 것부터");
  const recent = run("--since", "2026-12-20");
  assert.match(recent, /2026-12-20부터 1개/);
  assert.doesNotMatch(recent, /예전 의견/);
  assert.throws(() => run("--since", "12-20"), "날짜 형식이 틀리면 실패");
});
