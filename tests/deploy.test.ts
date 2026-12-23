import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { publishTime } from "../lib/content/publish.ts";

const [app] = createRequire(import.meta.url)("../deploy/ecosystem.config.cjs").apps;
const hostname: string = app.args[app.args.indexOf("-H") + 1];
const read = (name: string) => readFileSync(`deploy/${name}`, "utf8");
const SITES = ["nuhoxy.kro.kr.caddy", "nuhoxy.com.caddy"];

test("앱은 같은 서버의 Caddy만 닿는 127.0.0.1에만 연다(X-Real-IP 위조 차단)", () => {
  // next start는 HOST 환경변수를 읽지 않으므로 -H가 있어야 한다.
  assert.ok(app.args.includes("-H"));
  assert.equal(hostname, "127.0.0.1");
  assert.equal(app.env.PORT, "3013");
  assert.equal(app.env.HOST, undefined);
});

test("요청 제한을 메모리에서 세므로 프로세스는 하나다", () => {
  assert.equal(app.exec_mode, "fork");
  assert.equal(app.instances, 1);
});

test("모든 Caddy 설정이 같은 주소로 보내고 X-Real-IP를 덮어쓴다", () => {
  for (const file of SITES) {
    const config = read(file);
    assert.ok(config.includes(`reverse_proxy ${hostname}:${app.env.PORT}`), file);
    assert.ok(config.includes("header_up X-Real-IP {remote_host}"), file);
    assert.ok(/request_body \{\s*max_size \d+KB/.test(config), file);
    assert.ok(!/^\s*log\b/m.test(config), `${file}: 접속 기록을 켜지 않는다`);
  }
});

test("Caddy 설정의 괄호가 맞는다", () => {
  for (const file of [...SITES, "log-filter.caddy"]) {
    const code = read(file).replace(/^\s*#.*$/gm, "");
    assert.equal(code.match(/\{$/gm)?.length, code.match(/^\s*\}$/gm)?.length, file);
  }
});

test("배포 스크립트는 문법이 맞고 PM2와 같은 폴더와 주소를 쓴다", () => {
  execFileSync("bash", ["-n", "deploy/release.sh"]);
  const script = read("release.sh");
  assert.ok(script.includes(`LIVE=${app.env.NEXT_DIST_DIR}`));
  assert.ok(script.includes(`URL="http://${hostname}:${app.env.PORT}/"`));
  assert.ok(!/\blockf\b|launchd|launchctl/.test(script), "맥 전용 명령이 남았다");
});

/** systemd 설정 파일에서 키의 값들. 주석 줄은 뺀다. */
const values = (file: string, key: string) =>
  read(file)
    .split("\n")
    .filter((line) => line.startsWith(`${key}=`))
    .map((line) => line.slice(key.length + 1));

test("예약 공개 서비스는 ubuntu 사용자로 저장소의 release.sh --if-due를 돌린다", () => {
  assert.ok(!existsSync("deploy/kr.nuhoxy.release.plist"), "launchd 설정이 남았다");
  const file = "nuhoxy-release.service";
  assert.deepEqual(values(file, "Type"), ["oneshot"]);
  assert.deepEqual(values(file, "User"), ["ubuntu"]);
  const [dir] = values(file, "WorkingDirectory");
  assert.deepEqual(values(file, "ExecStart"), [`${dir}/deploy/release.sh --if-due`]);
  // NODE_ENV=production이면 npm ci가 빌드에 필요한 devDependencies를 빼고 깐다.
  assert.ok(!values(file, "Environment").some((value) => value.includes("NODE_ENV")));
});

test("예약 타이머는 매일 한국 시간으로, 그날 공개 시각이 모두 지난 뒤에 돌고 꺼져 있던 동안의 실행을 메운다", async () => {
  const file = "nuhoxy-release.timer";
  assert.deepEqual(values(file, "Persistent"), ["true"]);
  const [calendar] = values(file, "OnCalendar");
  const match = /^\*-\*-\* (\d\d):(\d\d):00 Asia\/Seoul$/.exec(calendar ?? "");
  assert.ok(match, `OnCalendar=${calendar}`);
  const runsAt = Number(match[1]) * 60 + Number(match[2]);

  // 한국 시간으로 그날 몇 분째에 열리는지. 그 시각보다 늦게 열리는 편은 다음 날 저녁에야 나간다.
  const items = await Promise.all(itemFiles().map(readItem));
  for (const item of items) {
    const time = publishTime(item);
    if (time === null || !Number.isFinite(time)) continue;
    const kst = new Date(time + 9 * 3600_000);
    const opensAt = kst.getUTCHours() * 60 + kst.getUTCMinutes();
    assert.ok(opensAt <= runsAt, `${item.slug}: ${kst.toISOString().slice(11, 16)}에 열리는데 타이머는 ${match[1]}:${match[2]}`);
  }
});
