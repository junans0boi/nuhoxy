/** 배포 스크립트를 시험용 폴더에서 돌린다. pm2, npm, node, curl은 흉내만 내고 폴더를 옮기는 일은 진짜로 한다. */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";

const missing = ["bash", "rsync"].some((name) => spawnSync("which", [name]).status !== 0);
const root = mkdtempSync(join(tmpdir(), "nuhoxy-release-"));
after(() => rmSync(root, { recursive: true, force: true }));

const at = (name: string) => join(root, name);
/** 폴더에 든 빌드의 이름. 없으면 null */
const version = (dir: string) => (existsSync(at(dir)) ? readFileSync(at(`${dir}/BUILD_ID`), "utf8").trim() : null);
const put = (dir: string, name: string) => {
  mkdirSync(at(dir), { recursive: true });
  writeFileSync(at(`${dir}/BUILD_ID`), name);
};
const state = () => ({ live: version(".next-live"), previous: version(".next-previous"), old: version(".next-old"), hold: existsSync(at(".next-hold")) });

/** @param build 이번에 나올 빌드의 이름. "broken"으로 시작하면 켜도 열리지 않는다. */
function release(option = "", build = "new", due = true): number | null {
  const args = option ? [option] : [];
  return spawnSync(at("deploy/release.sh"), args, {
    env: { ...process.env, PATH: `${at("bin")}:${process.env.PATH}`, NUHOXY_LOCKED: "1", BUILD: build, DUE: due ? "0" : "3" },
  }).status;
}

beforeEach(() => {
  rmSync(root, { recursive: true, force: true });
  mkdirSync(at("bin"), { recursive: true });
  mkdirSync(at("deploy"));
  cpSync("deploy/release.sh", at("deploy/release.sh"));
  writeFileSync(at(".env.local"), "NEXT_PUBLIC_SITE_URL=https://example.com\n");
  const stubs = {
    pm2: "exit 0",
    sleep: "exit 0",
    npm: 'mkdir -p .next && echo "$BUILD" > .next/BUILD_ID',
    node: 'exit "$DUE"',
    curl: "! grep -q ^broken .next-live/BUILD_ID",
  };
  for (const [name, body] of Object.entries(stubs)) {
    writeFileSync(at(`bin/${name}`), `#!/bin/bash\n${body}\n`);
    chmodSync(at(`bin/${name}`), 0o755);
  }
  execFileSync("chmod", ["+x", at("deploy/release.sh")]);
});

test("새로 배포하면 돌던 버전이 앞 버전이 된다", { skip: missing }, () => {
  put(".next-live", "v1");
  assert.equal(release("", "v2"), 0);
  assert.deepEqual(state(), { live: "v2", previous: "v1", old: null, hold: false });
});

test("되돌린 뒤에는 예약이 그 코드를 다시 내보내지 않는다", { skip: missing }, () => {
  put(".next-live", "v2");
  put(".next-previous", "v1");
  assert.equal(release("--back"), 0);
  assert.equal(release("--if-due", "v2-again"), 0);
  assert.deepEqual(state(), { live: "v1", previous: "v2", old: null, hold: true });

  assert.equal(release("--back"), 0);
  assert.deepEqual(state(), { live: "v2", previous: "v1", old: null, hold: false });
  assert.equal(release("--if-due", "v3"), 0);
  assert.equal(state().live, "v3");
});

test("새 버전이 열리지 않으면 돌던 버전으로 돌아가고 사람이 배포할 때까지 예약을 멈춘다", { skip: missing }, () => {
  put(".next-live", "v2");
  put(".next-previous", "v1");
  assert.equal(release("", "broken"), 1);
  assert.deepEqual(state(), { live: "v2", previous: "v1", old: null, hold: true });
  for (const live of ["v1", "v2"]) {
    assert.equal(release("--back"), 0);
    assert.deepEqual([state().live, state().hold], [live, true]);
  }
  assert.equal(release("", "v3"), 0);
  assert.deepEqual(state(), { live: "v3", previous: "v2", old: null, hold: false });
});

test("새 버전을 기다리다 끊겨도 잘 돌던 버전을 잃지 않는다", { skip: missing }, () => {
  const interrupted = () => {
    rmSync(at(".next-hold"), { force: true });
    put(".next-live", "broken");
    put(".next-old", "v2");
    put(".next-previous", "v1");
  };
  interrupted();
  assert.equal(release("", "broken-again"), 1);
  assert.equal(state().live, "v2");
  interrupted();
  assert.equal(release("", "v3"), 0);
  assert.deepEqual(state(), { live: "v3", previous: "v2", old: null, hold: false });
  for (const option of ["--back", "--if-due"]) {
    interrupted();
    assert.equal(release(option), 1);
    assert.deepEqual(state(), { live: "v2", previous: "v1", old: null, hold: true });
  }
});

test("열 콘텐츠가 없으면 빌드하지 않고, 모르는 옵션은 아무것도 하지 않는다", { skip: missing }, () => {
  put(".next-live", "v1");
  assert.equal(release("--if-due", "v2", false), 0);
  assert.equal(release("--what"), 2);
  assert.equal(state().live, "v1");
});
