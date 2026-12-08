/** 방문 측정 저장: 날짜(KST)·이벤트·slug·유입별 횟수만 남긴다. */
import type { Hit } from "../analytics/events.ts";
import { kstDate } from "../time.ts";
import { type Db, ensureSchema } from "./db.ts";

const DDL = `
  CREATE TABLE IF NOT EXISTS daily_metrics (
    day TEXT NOT NULL,
    event TEXT NOT NULL,
    slug TEXT NOT NULL,
    source TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (day, event, slug, source)
  ) WITHOUT ROWID;
`;

export function recordHit(db: Db, { event, slug, source }: Hit, now = new Date()): void {
  ensureSchema(db, "metrics", DDL);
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

/** sinceDay("YYYY-MM-DD") 이후의 집계 */
export function readMetrics(db: Db, sinceDay: string): MetricRow[] {
  ensureSchema(db, "metrics", DDL);
  const rows = db
    .prepare(
      `SELECT day, event, slug, source, count FROM daily_metrics
       WHERE day >= ? ORDER BY day, slug, event, source`,
    )
    .all(sinceDay);
  return rows.map((row) => ({
    day: String(row.day),
    event: String(row.event),
    slug: String(row.slug),
    source: String(row.source),
    count: Number(row.count),
  }));
}
