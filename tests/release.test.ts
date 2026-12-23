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
function release(option = "", build = "new", due = true, env: Record<string, string> = {}): number | null {
  const args = option ? [option] : [];
  return spawnSync(at("deploy/release.sh"), args, {
    env: { ...process.env, PATH: `${at("bin")}:${process.env.PATH}`, NUHOXY_LOCKED: "1", BUILD: build, DUE: due ? "0" : "3", ...env },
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
    // npm ci는 node_modules를 지우고 새로 깐다. CI_FAIL이 있으면 지운 뒤 실패한다.
    npm: [
      'echo "$1" >> npm.log',
      'if [ "$1" = ci ]; then rm -rf node_modules; [ -z "$CI_FAIL" ] || exit 1; mkdir node_modules; exit 0; fi',
      'mkdir -p .next && echo "$BUILD" > .next/BUILD_ID',
    ].join("\n"),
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

/** 폴더를 n번째로 옮긴 직후나 n번째로 기다리는 중에 스크립트를 죽인다. 끝까지 갔으면 false */
function killAt(command: "mv" | "sleep", n: number, option: string, build: string): boolean {
  rmSync(at("count"), { force: true });
  const real = command === "mv" ? '/bin/mv "$@"' : ":";
  writeFileSync(at(`bin/${command}`), `#!/bin/bash\n${real}\necho >> count\nif [ "$(wc -l < count)" -eq ${n} ]; then kill -9 $PPID; fi\n`);
  chmodSync(at(`bin/${command}`), 0o755);
  const killed = release(option, build) === null;
  writeFileSync(at(`bin/${command}`), command === "mv" ? '#!/bin/bash\nexec /bin/mv "$@"\n' : "#!/bin/bash\n");
  return killed;
}

const start = () => {
  for (const dir of [".next-live", ".next-previous", ".next-old", ".next-swap", ".next-new"]) rmSync(at(dir), { recursive: true, force: true });
  rmSync(at(".next-hold"), { force: true });
  put(".next-live", "v2");
  put(".next-previous", "v1");
};
const POINTS = [["mv", 1], ["mv", 2], ["mv", 3], ["sleep", 1]] as const;

test("되돌리기가 어디서 끊겨도, 예약은 되돌린 코드를 내보내지 않고 다시 하면 앞 버전이 돈다", { skip: missing }, () => {
  for (const [command, n] of POINTS) {
    start();
    assert.ok(killAt(command, n, "--back", "x"), `${command} ${n}`);
    release("--if-due", "v2-again");
    assert.notEqual(state().live, "v2-again", `${command} ${n}`);

    start();
    killAt(command, n, "--back", "x");
    // 이미 다 바뀐 뒤에 끊겼으면 다시 할 필요가 없다.
    if (existsSync(at(".next-swap"))) release("--back");
    assert.deepEqual([state().live, state().previous, state().hold], ["v1", "v2", true], `${command} ${n}`);
  }
});

test("배포가 어디서 끊겨도 잘 돌던 버전이 남고 다음 실행이 마저 끝낸다", { skip: missing }, () => {
  for (const [command, n] of POINTS) {
    start();
    assert.ok(killAt(command, n, "", "v3"), `${command} ${n}`);
    assert.ok(Object.values(state()).includes("v2"), `${command} ${n}: v2가 사라졌다`);
    assert.equal(release("--if-due", "x", false), 0);
    assert.ok(["v2", "v3"].includes(state().live ?? ""), `${command} ${n}`);
    assert.deepEqual([state().old, state().hold], [null, false], `${command} ${n}`);
    if (command === "sleep") assert.equal(state().live, "v3", "잘 열린 새 버전을 옛 버전으로 돌리지 않는다");

    // 새 버전이 열리지 않는 것이었으면 돌던 버전으로 돌아가고 예약이 멈춘다.
    start();
    killAt(command, n, "", "broken");
    release("--if-due", "x", false);
    assert.equal(state().live, "v2", `${command} ${n}`);
    assert.equal(release("", "v4"), 0);
    assert.deepEqual([state().live, state().old, state().hold], ["v4", null, false], `${command} ${n}`);
  }
});

test("열 콘텐츠가 없으면 빌드하지 않고, 모르는 옵션은 아무것도 하지 않는다", { skip: missing }, () => {
  put(".next-live", "v1");
  assert.equal(release("--if-due", "v2", false), 0);
  assert.equal(release("--what"), 2);
  assert.equal(state().live, "v1");
});

test("package-lock.json이 마지막으로 깐 것과 다를 때만 빌드 앞에서 npm ci를 하고, 실패하면 빌드하지 않는다", { skip: missing }, () => {
  const installs = () => (existsSync(at("npm.log")) ? readFileSync(at("npm.log"), "utf8").split("\n").filter((line) => line === "ci").length : 0);
  put(".next-live", "v1");
  writeFileSync(at("package-lock.json"), "a");
  assert.equal(release("", "v2"), 0);
  assert.equal(release("", "v3"), 0);
  assert.equal(installs(), 1);

  writeFileSync(at("package-lock.json"), "b");
  assert.equal(release("", "v4", true, { CI_FAIL: "1" }), 1);
  assert.equal(state().live, "v3");
  // 실패한 설치는 깐 것으로 치지 않아 다음 실행이 다시 깐다.
  assert.equal(release("", "v4"), 0);
  assert.deepEqual([installs(), state().live], [3, "v4"]);
});

test("다른 배포가 잠금을 쥐고 있으면 아무것도 하지 않는다", { skip: missing }, () => {
  put(".next-live", "v1");
  // 맥에는 flock이 없어 흉내 낸다. 0이면 잠금을 얻은 것, 1이면 다른 것이 쥐고 있는 것이다.
  for (const [held, code, live] of [[true, 1, "v1"], [false, 0, "v2"]] as const) {
    writeFileSync(at("bin/flock"), `#!/bin/bash\nexit ${held ? 1 : 0}\n`);
    chmodSync(at("bin/flock"), 0o755);
    assert.equal(release("", "v2", true, { NUHOXY_LOCKED: "" }), code);
    assert.equal(state().live, live);
  }
  assert.ok(existsSync(at(".next-release.lock")));
});
