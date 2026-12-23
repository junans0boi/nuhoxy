/** 방문 측정 저장: 날짜(KST), 이벤트, slug, 유입별 횟수만 남긴다. */
import type { Hit } from "../analytics/events.ts";
import type { Visitors } from "../analytics/visitors.ts";
import { kstDate } from "../time.ts";
import type { Db } from "./db.ts";

export function recordHit(db: Db, { event, slug, source }: Hit, now = new Date()): void {
  db.prepare(
    `INSERT INTO daily_metrics (day, event, slug, source, count) VALUES (?, ?, ?, ?, 1)
     ON CONFLICT (day, event, slug, source) DO UPDATE SET count = count + 1`,
  ).run(kstDate(now), event, slug, source);
}

export interface MetricRow {
  day: string;
  event: string;
  slug: string;
  source: string;
  count: number;
}

/** 모든 집계. 날짜순 */
export function readMetrics(db: Db): MetricRow[] {
  const rows = db.prepare("SELECT day, event, slug, source, count FROM daily_metrics ORDER BY day, slug, event, source").all();
  return rows.map((row) => ({
    day: String(row.day),
    event: String(row.event),
    slug: String(row.slug),
    source: String(row.source),
    count: Number(row.count),
  }));
}

/** 홈에 보이는 접속자 수. daily_visit만 더한다. */
export function visitorTotals(db: Db, now = new Date()): Visitors {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN day = ? THEN count END), 0) AS today, COALESCE(SUM(count), 0) AS total
       FROM daily_metrics WHERE event = 'daily_visit'`,
    )
    .get(kstDate(now));
  return { today: Number(row?.today ?? 0), total: Number(row?.total ?? 0) };
}
