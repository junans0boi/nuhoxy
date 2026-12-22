/** 방문 집계 조회. 사용: npm run stats */
import { existsSync } from "node:fs";
import { summarize } from "../lib/analytics/summary.ts";
import { itemFiles } from "../lib/content/files.ts";
import { dbPath, openDb } from "../lib/server/db.ts";
import { type MetricRow, readMetrics } from "../lib/server/metrics.ts";
import { kstDate } from "../lib/time.ts";

const file = dbPath();
const rows = existsSync(file) ? readMetrics(openDb(file)) : [];
const since = kstDate(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000));

const slugs = new Set(itemFiles().map((name) => name.replace(/\.ts$/, "")));
const itemName = ({ slug }: MetricRow) => (slugs.has(slug) ? slug : slug === "home" ? "(홈)" : "(그 밖의 화면)");

console.log(file);
if (rows.length === 0) {
  console.log("집계가 없습니다.");
} else {
  const recent = rows.filter((row) => row.day >= since);
  console.log(`\n최근 7일 (${since}부터, 한국 시간)`);
  console.table(summarize(recent, itemName));
  console.log(`전체 (${rows[0].day}부터)`);
  console.table(summarize(rows, itemName));
  console.log("최근 7일, 들어온 곳별");
  console.table(summarize(recent, (row) => row.source));
  console.log("방문은 화면을 연 횟수다. 친구 방문과 친구 시작은 그 링크의 콘텐츠에 센다.");
}
