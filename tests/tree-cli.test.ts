import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { openDb } from "../lib/server/db.ts";
import { AFTER, setup } from "./tree-helpers.ts";

test("운영자 CLI: 신고 목록, 복구, 삭제, 트리 삭제, 만료 정리", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-cli-"));
  const run = (args: string[], env: Record<string, string> = {}) =>
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/tree.ts", ...args], {
      env: { ...process.env, DATA_DIR: dir, ...env },
      encoding: "utf8",
      stdio: "pipe",
    });
  try {
    const t = setup(openDb(path.join(dir, "nuhoxy.db")));
    const { id, key } = (await t.createTree()).data;
    const first = (await t.writeLetter(id, { body: "첫째 신고" })).data;
    const second = (await t.writeLetter(id, { body: "둘째 신고" })).data;
    await t.writeLetter(id, { body: "신고 안 한 편지" });
    t.at(AFTER);
    await t.reportLetter(id, first.letterId, key);
    await t.reportLetter(id, second.letterId, key);

    const listed = run(["reports"]);
    assert.match(listed, /첫째 신고/);
    assert.match(listed, /둘째 신고/);
    assert.doesNotMatch(listed, /신고 안 한 편지/, "신고되지 않은 편지는 보여주지 않는다");

    run(["restore", first.letterId]);
    run(["remove", second.letterId]);
    assert.throws(() => run(["restore", second.letterId]));
    assert.throws(() => run(["remove", "없는편지"]));
    assert.match(run(["reports"]), /없습니다/);
    const owner = await t.ownerTree(id, key);
    assert.equal(owner.data.count, 2);
    assert.ok(!owner.text.includes("둘째 신고"));

    assert.match(run(["purge"]), /아직/);
    assert.match(run(["remove-tree", id]), /편지 2통/);
    assert.equal((await t.ownerTree(id, key)).status, 404);

    const past = { TREE_REVEAL_AT: "2020-01-01T00:00:00Z", TREE_DELETE_AT: "2020-02-01T00:00:00Z" };
    assert.match(run(["purge"], past), /삭제했습니다/);
    assert.throws(() => run(["뭐지"]));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
