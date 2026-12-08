import assert from "node:assert/strict";
import { test } from "node:test";
import { openDb } from "../lib/server/db.ts";
import { deleteReports, listOpenReports, recordReport, resolveReport } from "../lib/server/reports.ts";

test("신고 기록, 중복 방지, 처리, 삭제", () => {
  const db = openDb(":memory:");
  assert.ok(recordReport(db, "letter", "1"));
  assert.ok(!recordReport(db, "letter", "1"));
  assert.ok(recordReport(db, "letter", "2"));
  assert.deepEqual(listOpenReports(db, "letter").map((r) => r.targetId), ["1", "2"]);
  assert.equal(listOpenReports(db, "other").length, 0);

  assert.ok(resolveReport(db, "letter", "1", "restored"));
  assert.ok(!resolveReport(db, "letter", "1", "removed"));
  assert.ok(recordReport(db, "letter", "1"), "복구한 대상은 다시 신고할 수 있다");

  deleteReports(db, "letter", ["1", "2"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reports").get()?.n, 0);
});
