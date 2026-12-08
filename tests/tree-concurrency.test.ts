/** 여러 프로세스가 같은 DB 파일에 동시에 써도 상한이 지켜지는지 본다. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { openDb } from "../lib/server/db.ts";
import { setup } from "./tree-helpers.ts";

const WRITER = fileURLToPath(new URL("./tree-writer.ts", import.meta.url));

function runWriter(args: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--experimental-strip-types", "--no-warnings", WRITER, ...args]);
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (err += chunk));
    child.on("close", (code) => (code === 0 ? resolve(Number(out)) : reject(new Error(err))));
  });
}

for (const { name, sharedIp, expected } of [
  { name: "트리당 50통", sharedIp: "", expected: 50 },
  { name: "IP당 하루 20통", sharedIp: "10.9.9.9", expected: 20 },
]) {
  test(`프로세스 여러 개가 동시에 써도 지켜진다: ${name}`, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "nuhoxy-tree-"));
    try {
      const file = path.join(dir, "nuhoxy.db");
      const t = setup(openDb(file));
      const { id } = (await t.createTree()).data;
      const startAt = String(Date.now() + 1500);
      const saved = await Promise.all([0, 1, 2, 3].map((n) => runWriter([file, id, String(n), startAt, sharedIp])));
      assert.equal(
        saved.reduce((a, b) => a + b, 0),
        expected,
      );
      assert.equal(t.db.prepare("SELECT COUNT(*) AS n FROM tree_letters").get()?.n, expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
