/** SQLite 접근 (D2). 파일 하나를 모듈들이 함께 쓰고, 테이블은 모듈마다 만든다. */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Db = DatabaseSync;

/** 새 연결을 연다. 테스트는 ":memory:"를 쓴다. 앱 코드는 getDb()를 쓴다. */
export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  return db;
}

export function dbPath(): string {
  const dir = process.env.DATA_DIR || "data";
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), dir, "nuhoxy.db");
}

const shared = globalThis as typeof globalThis & { nuhoxyDb?: Db };

/** 프로세스에서 공유하는 연결. 요청 처리 중에만 호출한다(모듈 최상단에서 부르지 않는다). */
export function getDb(): Db {
  shared.nuhoxyDb ??= openDb(dbPath());
  return shared.nuhoxyDb;
}

const applied = new WeakMap<Db, Set<string>>();
// db.isTransaction은 Node 22.16부터라 직접 기록한다.
const inTransaction = new WeakSet<Db>();

/**
 * 모듈의 테이블을 연결당 한 번 만든다. ddl은 `CREATE ... IF NOT EXISTS`로 쓴다.
 * 이미 배포된 테이블의 열을 바꿀 때는 이 함수로 안 되므로 따로 마이그레이션한다.
 */
export function ensureSchema(db: Db, name: string, ddl: string): void {
  let names = applied.get(db);
  if (!names) applied.set(db, (names = new Set()));
  if (names.has(name)) return;
  db.exec(ddl);
  // 트랜잭션 안에서 만든 테이블은 되돌려질 수 있으므로 그때는 기록하지 않는다.
  if (!inTransaction.has(db)) names.add(name);
}

/** fn을 쓰기 트랜잭션으로 실행한다. 예외가 나면 되돌린다. fn은 동기 함수여야 한다. */
export function transaction<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  inTransaction.add(db);
  try {
    const result = fn();
    if (result instanceof Promise) throw new TypeError("transaction() requires a synchronous function");
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    inTransaction.delete(db);
  }
}
