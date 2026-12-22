import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const [app] = createRequire(import.meta.url)("../deploy/ecosystem.config.cjs").apps;
const hostname: string = app.args[app.args.indexOf("-H") + 1];
const read = (name: string) => readFileSync(`deploy/${name}`, "utf8");
const SITES = ["nuhoxy.kro.kr.caddy", "nuhoxy.com.caddy"];

test("앱은 Caddy가 접속하는 주소에만 바인딩한다(X-Real-IP 위조 차단)", () => {
  // next start는 HOST 환경변수를 읽지 않으므로 -H가 있어야 한다.
  assert.ok(app.args.includes("-H"));
  assert.notEqual(hostname, "0.0.0.0");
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
  assert.ok(script.includes(hostname) && script.includes(app.env.PORT));
});
