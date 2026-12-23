/**
 * 측정용 SQLite 파일. 방문 집계(daily_metrics)와 의견 보내기(feedback)가 들어 있다.
 * 이전 버전의 nuhoxy.db에는 이용자가 쓴 글이 남아 있을 수 있어 열지도 바꾸지도 않는다(정리는 deploy/DEPLOY.md).
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Db = DatabaseSync;

const DDL = `
  CREATE TABLE IF NOT EXISTS daily_metrics (
    day TEXT NOT NULL,
    event TEXT NOT NULL,
    slug TEXT NOT NULL,
    source TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (day, event, slug, source)
  ) WITHOUT ROWID;

  -- 의견 보내기. created_at은 한국 시간 "YYYY-MM-DD HH:MM:SS", slug는 테스트에서 왔을 때만. IP, 브라우저 정보는 두지 않는다.
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    kind TEXT NOT NULL,
    slug TEXT,
    body TEXT NOT NULL
  );
`;

/** 새 연결을 열고 표가 없으면 만든다. 테스트는 ":memory:"를 쓴다. 앱 코드는 getDb()를 쓴다. */
export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
  db.exec(DDL);
  return db;
}

export function dbPath(): string {
  const dir = process.env.DATA_DIR || "data";
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), dir, "metrics.db");
}

const shared = globalThis as typeof globalThis & { metricsDb?: Db };

/** 프로세스에서 공유하는 연결. 요청 처리 중에만 호출한다(모듈 최상단에서 부르지 않는다). */
export function getDb(): Db {
  shared.metricsDb ??= openDb(dbPath());
  return shared.metricsDb;
}

/** 파일이 이미 있을 때만 공유 연결을 연다. 읽기만 하는 곳에서 빈 파일을 만들지 않으려고 쓴다. */
export function existingDb(): Db | null {
  return shared.metricsDb ?? (existsSync(dbPath()) ? getDb() : null);
}
