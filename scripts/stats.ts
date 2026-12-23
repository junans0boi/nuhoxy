/** 방문 집계 조회. 사용: npm run stats */
import { existsSync } from "node:fs";
import { byDay, lastDays, summarize, summarizeSpicy } from "../lib/analytics/summary.ts";
import { itemFiles } from "../lib/content/files.ts";
import { dbPath, openDb } from "../lib/server/db.ts";
import { type MetricRow, readMetrics } from "../lib/server/metrics.ts";

const file = dbPath();
const rows = existsSync(file) ? readMetrics(openDb(file)) : [];
const days = lastDays(14);
const since = days[7];

const slugs = new Set(itemFiles().map((name) => name.replace(/\.ts$/, "")));
const itemName = ({ slug }: MetricRow) => (slugs.has(slug) ? slug : slug === "home" ? "(홈)" : "(그 밖의 화면)");

console.log(file);
if (rows.length === 0) {
  console.log("집계가 없습니다.");
} else {
  const recent = rows.filter((row) => row.day >= since);
  console.log(`\n최근 14일 날짜별 (${days[0]}부터, 한국 시간)`);
  console.table(byDay(rows, days));
  console.log(`\n최근 7일 (${since}부터, 한국 시간)`);
  console.table(summarize(recent, itemName));
  console.log(`전체 (${rows[0].day}부터)`);
  console.table(summarize(rows, itemName));
  console.log("최근 7일, 들어온 곳별");
  console.table(summarize(recent, (row) => row.source));
  const spicy = summarizeSpicy(rows, itemName);
  if (Object.keys(spicy).length > 0) {
    console.log("최근 7일 매운맛 (매운맛을 연 콘텐츠만)");
    console.table(summarizeSpicy(recent, itemName));
    console.log(`전체 매운맛 (${rows[0].day}부터)`);
    console.table(spicy);
  }
  console.log("접속자는 브라우저마다 하루 한 번, 그날 처음 연 화면에 센다. 방문은 화면을 연 횟수다.");
  console.log("다시 온은 접속자 가운데 처음 온 날이 아닌 날에 온 브라우저다. 저장소가 막힌 브라우저는 세지 않는다.");
  console.log("친구 방문과 친구 시작은 그 링크의 콘텐츠에 센다.");
  console.log("매운맛 저장과 공유는 매운맛을 고른 채 한 것이고, 위 표의 저장과 공유에도 들어 있다.");
}
