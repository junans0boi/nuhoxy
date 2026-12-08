import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { ensureSchema, openDb, transaction } from "../lib/server/db.ts";

const DDL = "CREATE TABLE IF NOT EXISTS t (v TEXT)";
const count = (db: ReturnType<typeof openDb>) => db.prepare("SELECT COUNT(*) AS n FROM t").get()?.n;

test("없는 폴더를 만들고 파일 DB를 연다", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-"));
  const db = openDb(path.join(dir, "nested", "a.db"));
  ensureSchema(db, "t", DDL);
  ensureSchema(db, "t", DDL);
  assert.equal(count(db), 0);
  db.close();
  rmSync(dir, { recursive: true });
});

test("예외가 나면 트랜잭션을 되돌린다", () => {
  const db = openDb(":memory:");
  assert.throws(() =>
    transaction(db, () => {
      ensureSchema(db, "t", DDL);
      db.exec("INSERT INTO t VALUES ('a')");
      throw new Error("boom");
    }),
  );
  ensureSchema(db, "t", DDL);
  assert.equal(count(db), 0);
  transaction(db, () => db.exec("INSERT INTO t VALUES ('b')"));
  assert.equal(count(db), 1);
});
