/**
 * 신고 기록 (D21). 신고 대상의 숨김·복구·삭제는 대상을 가진 모듈이 한다.
 * 권한 확인(주인만, 공개 후)도 호출하는 쪽 책임이다.
 *
 *   transaction(db, () => {
 *     hideLetter(db, id);                  // 즉시 숨김
 *     recordReport(db, "letter", id);      // 운영자 목록에 올림
 *   });
 */
import { type Db, ensureSchema } from "./db.ts";

const DDL = `
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    resolved_at TEXT,
    resolution TEXT
  );
  CREATE UNIQUE INDEX IF NOT EXISTS reports_open ON reports (target_type, target_id) WHERE resolved_at IS NULL;
`;

export interface Report {
  id: number;
  targetType: string;
  targetId: string;
  createdAt: string;
}

export type Resolution = "restored" | "removed";

function schema(db: Db): void {
  ensureSchema(db, "reports", DDL);
}

/** 이미 처리를 기다리는 신고가 있으면 false */
export function recordReport(db: Db, targetType: string, targetId: string, now = new Date()): boolean {
  schema(db);
  const result = db
    .prepare("INSERT OR IGNORE INTO reports (target_type, target_id, created_at) VALUES (?, ?, ?)")
    .run(targetType, targetId, now.toISOString());
  return Number(result.changes) === 1;
}

/** 처리를 기다리는 신고. 오래된 것부터 */
export function listOpenReports(db: Db, targetType?: string): Report[] {
  schema(db);
  const rows = db
    .prepare(
      `SELECT id, target_type, target_id, created_at FROM reports
       WHERE resolved_at IS NULL AND (? IS NULL OR target_type = ?) ORDER BY id`,
    )
    .all(targetType ?? null, targetType ?? null);
  return rows.map((row) => ({
    id: Number(row.id),
    targetType: String(row.target_type),
    targetId: String(row.target_id),
    createdAt: String(row.created_at),
  }));
}

/** 운영자 처리 결과를 남긴다. 대기 중인 신고가 없으면 false */
export function resolveReport(
  db: Db,
  targetType: string,
  targetId: string,
  resolution: Resolution,
  now = new Date(),
): boolean {
  schema(db);
  const result = db
    .prepare(
      `UPDATE reports SET resolved_at = ?, resolution = ?
       WHERE target_type = ? AND target_id = ? AND resolved_at IS NULL`,
    )
    .run(now.toISOString(), resolution, targetType, targetId);
  return Number(result.changes) === 1;
}

/** 대상 데이터를 지울 때(D17) 신고 기록도 지운다. */
export function deleteReports(db: Db, targetType: string, targetIds: string[]): void {
  schema(db);
  const statement = db.prepare("DELETE FROM reports WHERE target_type = ? AND target_id = ?");
  for (const id of targetIds) statement.run(targetType, id);
}
