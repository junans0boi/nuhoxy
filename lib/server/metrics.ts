/** 방문 측정 저장: 날짜(KST), 이벤트, slug, 유입별 횟수만 남긴다. */
import type { Hit } from "../analytics/events.ts";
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
