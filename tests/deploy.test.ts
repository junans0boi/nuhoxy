import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const [app] = createRequire(import.meta.url)("../deploy/ecosystem.config.cjs").apps;
const hostname: string = app.args[app.args.indexOf("-H") + 1];

test("앱은 Caddy가 접속하는 주소에만 바인딩한다(X-Real-IP 위조 차단)", () => {
  // next start는 HOST 환경변수를 읽지 않으므로 -H가 있어야 한다.
  assert.ok(app.args.includes("-H"));
  assert.notEqual(hostname, "0.0.0.0");
  assert.equal(app.env.HOST, undefined);
});

test("모든 Caddy 설정이 같은 주소로 보내고 X-Real-IP를 덮어쓴다", () => {
  const files = readdirSync("deploy").filter((name) => name.endsWith(".caddy"));
  assert.ok(files.includes("nuhoxy.com.caddy"));
  for (const file of files) {
    const config = readFileSync(`deploy/${file}`, "utf8");
    assert.ok(config.includes(`reverse_proxy ${hostname}:${app.env.PORT}`), file);
    assert.ok(config.includes("header_up X-Real-IP {remote_host}"), file);
    assert.ok(/request_body \{\s*max_size \d+KB/.test(config), file);
  }
});
