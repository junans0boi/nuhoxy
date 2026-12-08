/** 방문 집계 조회. 사용: npm run stats -- [일수=14] */
import { dbPath, openDb } from "../lib/server/db.ts";
import { type MetricRow, readMetrics } from "../lib/server/metrics.ts";
import { kstDate } from "../lib/time.ts";

const days = Number(process.argv[2] ?? 14);
if (!Number.isInteger(days) || days < 1) {
  console.error("사용: npm run stats -- [일수]");
  process.exit(1);
}

const since = kstDate(new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000));
const rows = readMetrics(openDb(dbPath()), since);

/** keys가 같은 행을 묶고 이벤트를 열로 펼친다. */
function summarize(keys: (keyof MetricRow)[]) {
  const groups = new Map<string, Record<string, string | number>>();
  for (const row of rows) {
    const id = keys.map((key) => row[key]).join("|");
    let group = groups.get(id);
    if (!group) {
      group = Object.fromEntries(keys.map((key) => [key, row[key]]));
      Object.assign(group, { pageview: 0, start: 0, complete: 0, save: 0, share: 0 });
      groups.set(id, group);
    }
    group[row.event] = Number(group[row.event] ?? 0) + row.count;
  }
  return [...groups.values()];
}

console.log(`${dbPath()} — ${since}부터 ${days}일 (KST)`);
if (rows.length === 0) {
  console.log("집계가 없습니다.");
} else {
  console.log("\n날짜별");
  console.table(summarize(["day"]));
  console.log("콘텐츠별");
  console.table(summarize(["slug"]));
  console.log("유입별");
  console.table(summarize(["source"]));
}
