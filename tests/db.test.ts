import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { dbPath, openDb } from "../lib/server/db.ts";
import { readMetrics, recordHit } from "../lib/server/metrics.ts";

test("없는 폴더를 만들고, 이전 버전의 nuhoxy.db는 건드리지 않는다", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const before = process.env.DATA_DIR;
  t.after(() => (before === undefined ? delete process.env.DATA_DIR : (process.env.DATA_DIR = before)));

  process.env.DATA_DIR = dir;
  const old = path.join(dir, "nuhoxy.db");
  writeFileSync(old, "old letters");
  recordHit(openDb(dbPath()), { event: "pageview", slug: "home", source: "direct" });
  assert.equal(readFileSync(old, "utf8"), "old letters");

  process.env.DATA_DIR = path.join(dir, "nested");
  const file = dbPath();
  recordHit(openDb(file), { event: "start", slug: "home", source: "direct" });
  assert.equal(readMetrics(openDb(file)).length, 1, "다시 열어도 집계가 남는다");
});
