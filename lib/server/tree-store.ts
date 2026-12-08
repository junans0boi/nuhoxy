/**
 * 트리 편지 저장소 (docs/specs/tree.md). 시각 판정과 권한 확인은 부르는 쪽(tree-api, CLI)이 한다.
 * 키·토큰은 SHA-256 해시만, IP는 HMAC 값만 저장한다.
 */
import { type Db, ensureSchema } from "./db.ts";
import { newToken, sha256 } from "./identity.ts";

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
