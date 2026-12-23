/** 의견 보기. 사용: npm run feedback [-- --since YYYY-MM-DD] */
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { isDate } from "../lib/content/publish.ts";
import { cleanFeedback, FEEDBACK_KINDS, isFeedbackKind } from "../lib/feedback.ts";
import { dbPath, openDb } from "../lib/server/db.ts";
import { readFeedback } from "../lib/server/feedback.ts";

const LIMIT = 50;

const { values } = parseArgs({ options: { since: { type: "string" } } });
const since = values.since ?? "";
if (since && !isDate(since)) {
  console.error(`--since는 YYYY-MM-DD 형식이어야 합니다("${since}").`);
  process.exit(1);
}

const file = dbPath();
console.log(file);
// 읽기만 하는 곳에서 빈 파일을 만들지 않는다.
const { rows, counts } = existsSync(file) ? readFeedback(openDb(file), { since, limit: LIMIT }) : { rows: [], counts: {} };
const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
const label = (kind: string) => (isFeedbackKind(kind) ? FEEDBACK_KINDS[kind] : kind);

console.log(`\n${since ? `${since}부터` : "전체"} ${total}개 (한국 시간)`);
if (total === 0) {
  console.log("받은 의견이 없습니다.");
} else {
  console.table(Object.fromEntries(Object.entries(counts).map(([kind, n]) => [label(kind), { 개수: n }])));
  console.log(`최근 것부터 ${rows.length}개${total > rows.length ? ` (나머지 ${total - rows.length}개는 --since로 좁혀 본다)` : ""}\n`);
  for (const row of rows) {
    console.log(`#${row.id}  ${row.createdAt}  ${label(row.kind)}${row.slug ? `  [${row.slug}]` : ""}`);
    // 저장할 때 지웠지만, 터미널을 흔드는 글자가 남아 있을 때를 대비해 한 번 더 거른다.
    for (const line of cleanFeedback(row.body).split("\n")) console.log(`  ${line}`);
    console.log("");
  }
}
