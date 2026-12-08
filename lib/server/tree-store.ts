/**
 * 트리 편지 저장소 (docs/specs/tree.md). 시각 판정과 권한 확인은 부르는 쪽(tree-api, CLI)이 한다.
 * 키·토큰은 SHA-256 해시만, IP는 HMAC 값만 저장한다.
 */
import type { Letter, LetterInput, OrnamentId } from "../tree/shared.ts";
import { type Db, ensureSchema, transaction } from "./db.ts";
import { newToken, sha256 } from "./identity.ts";
import { deleteReports, listOpenReports, recordReport, resolveReport } from "./reports.ts";
import type { TreeTimes } from "./tree-config.ts";

/** 공통 신고 기록(reports)에서 편지를 가리키는 종류 이름 */
export const REPORT_TYPE = "letter";

const DDL = `
  CREATE TABLE IF NOT EXISTS tree_trees (
    id TEXT PRIMARY KEY,
    owner_nickname TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tree_letters (
    id TEXT PRIMARY KEY,
    tree_id TEXT NOT NULL REFERENCES tree_trees (id),
    nickname TEXT NOT NULL,
    body TEXT NOT NULL,
    ornament TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
    token_hash TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tree_letters_tree ON tree_letters (tree_id, created_at);
`;

/** 트랜잭션 밖에서 먼저 부른다. */
export function ensureTreeSchema(db: Db): void {
  ensureSchema(db, "tree", DDL);
}

export function insertTree(db: Db, ownerNickname: string, now: Date): { id: string; key: string } {
  const id = newToken(9);
  const key = newToken();
  db.prepare("INSERT INTO tree_trees (id, owner_nickname, key_hash, created_at) VALUES (?, ?, ?, ?)").run(
    id,
    ownerNickname,
    sha256(key),
    now.toISOString(),
  );
  return { id, key };
}

export interface TreeRow {
  ownerNickname: string;
  keyHash: string;
}

export function findTree(db: Db, id: string): TreeRow | null {
  const row = db.prepare("SELECT owner_nickname, key_hash FROM tree_trees WHERE id = ?").get(id);
  return row ? { ownerNickname: String(row.owner_nickname), keyHash: String(row.key_hash) } : null;
}

/** 숨긴 편지를 포함한 개수 (D18 상한 판정용) */
export function countAllLetters(db: Db, treeId: string): number {
  return Number(db.prepare("SELECT COUNT(*) AS n FROM tree_letters WHERE tree_id = ?").get(treeId)?.n);
}

export function insertLetter(
  db: Db,
  treeId: string,
  { nickname, body, ornament }: LetterInput,
  ipHash: string,
  now: Date,
): { letterId: string; token: string } {
  const letterId = newToken(12);
  const token = newToken();
  db.prepare(
    `INSERT INTO tree_letters (id, tree_id, nickname, body, ornament, token_hash, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(letterId, treeId, nickname, body, ornament, sha256(token), ipHash, now.toISOString());
  return { letterId, token };
}

const LETTER_COLUMNS = "id, nickname, body, ornament, created_at";

function toLetter(row: Record<string, unknown>): Letter {
  return {
    id: String(row.id),
    nickname: String(row.nickname),
    body: String(row.body),
    ornament: String(row.ornament) as OrnamentId,
    createdAt: String(row.created_at),
  };
}

/** 작성자 확인에 쓸 토큰 해시까지 읽는다. 해시는 응답에 담지 않는다. */
export function findLetter(db: Db, treeId: string, letterId: string): { letter: Letter; tokenHash: string } | null {
  const row = db
    .prepare(`SELECT ${LETTER_COLUMNS}, token_hash FROM tree_letters WHERE id = ? AND tree_id = ?`)
    .get(letterId, treeId);
  return row ? { letter: toLetter(row), tokenHash: String(row.token_hash) } : null;
}

export function countVisibleLetters(db: Db, treeId: string): number {
  const row = db
    .prepare("SELECT COUNT(*) AS n FROM tree_letters WHERE tree_id = ? AND status = 'visible'")
    .get(treeId);
  return Number(row?.n);
}

/** 숨긴 편지를 뺀 목록. 공개 시각 뒤 주인에게만 보낸다. */
export function listVisibleLetters(db: Db, treeId: string): Letter[] {
  return db
    .prepare(
      `SELECT ${LETTER_COLUMNS} FROM tree_letters WHERE tree_id = ? AND status = 'visible' ORDER BY created_at, id`,
    )
    .all(treeId)
    .map(toLetter);
}

/** 즉시 숨기고 운영자 목록에 올린다(D21). transaction() 안에서 부른다. 이 트리의 편지가 아니면 false */
export function reportLetter(db: Db, treeId: string, letterId: string, now: Date): boolean {
  const result = db
    .prepare("UPDATE tree_letters SET status = 'hidden' WHERE id = ? AND tree_id = ?")
    .run(letterId, treeId);
  if (Number(result.changes) !== 1) return false;
  recordReport(db, REPORT_TYPE, letterId, now);
  return true;
}

export function updateLetter(db: Db, letterId: string, { nickname, body, ornament }: LetterInput): void {
  db.prepare("UPDATE tree_letters SET nickname = ?, body = ?, ornament = ? WHERE id = ?").run(
    nickname,
    body,
    ornament,
    letterId,
  );
}

/** 편지를 지우는 길. 신고 기록도 함께 지운다. */
export function deleteLetter(db: Db, letterId: string): boolean {
  deleteReports(db, REPORT_TYPE, [letterId]);
  return Number(db.prepare("DELETE FROM tree_letters WHERE id = ?").run(letterId).changes) === 1;
}

export interface ReportedLetter extends Letter {
  treeId: string;
  reportedAt: string;
}

/** 처리를 기다리는 신고와 그 편지(운영자용). 신고되지 않은 편지는 읽지 않는다. */
export function listReportedLetters(db: Db): ReportedLetter[] {
  const select = db.prepare(`SELECT ${LETTER_COLUMNS}, tree_id FROM tree_letters WHERE id = ?`);
  return listOpenReports(db, REPORT_TYPE).flatMap((report) => {
    const row = select.get(report.targetId);
    return row ? [{ ...toLetter(row), treeId: String(row.tree_id), reportedAt: report.createdAt }] : [];
  });
}

/** 신고된 편지를 다시 보이게 한다. 대기 중인 신고가 없으면 false */
export function restoreLetter(db: Db, letterId: string, now = new Date()): boolean {
  return transaction(db, () => {
    if (!resolveReport(db, REPORT_TYPE, letterId, "restored", now)) return false;
    db.prepare("UPDATE tree_letters SET status = 'visible' WHERE id = ?").run(letterId);
    return true;
  });
}

/** 트리 하나와 그 편지를 지운다(삭제 요청 처리용). 없으면 null */
export function deleteTree(db: Db, treeId: string): { letters: number } | null {
  return transaction(db, () => {
    if (!findTree(db, treeId)) return null;
    const ids = db.prepare("SELECT id FROM tree_letters WHERE tree_id = ?").all(treeId);
    for (const row of ids) deleteLetter(db, String(row.id));
    db.prepare("DELETE FROM tree_trees WHERE id = ?").run(treeId);
    return { letters: ids.length };
  });
}

export interface Purged {
  trees: number;
  letters: number;
}

/**
 * 삭제 시각이 지났으면 트리·편지·신고 기록을 모두 지운다(D17). 아직이면 null.
 * 요청 처리와 운영자 CLI가 함께 쓴다. transaction() 밖에서 부른다.
 */
export function purgeExpired(db: Db, now: Date, { deleteAt }: TreeTimes): Purged | null {
  if (now < deleteAt) return null;
  ensureTreeSchema(db);
  if (!db.prepare("SELECT 1 FROM tree_trees LIMIT 1").get()) return { trees: 0, letters: 0 };

  db.exec("PRAGMA secure_delete = ON"); // 지운 자리를 파일에 남기지 않는다.
  const purged = transaction(db, () => {
    const ids = db.prepare("SELECT id FROM tree_letters").all().map((row) => String(row.id));
    deleteReports(db, REPORT_TYPE, ids);
    const letters = Number(db.prepare("DELETE FROM tree_letters").run().changes);
    const trees = Number(db.prepare("DELETE FROM tree_trees").run().changes);
    return { trees, letters };
  });
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  return purged;
}
