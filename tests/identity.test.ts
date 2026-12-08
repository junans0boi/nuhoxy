import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, clientIpHash, hashIp, newToken, sha256, tokenMatches } from "../lib/server/identity.ts";

const request = (headers: Record<string, string>) => new Request("http://localhost/", { headers });

test("X-Real-IP만 사용한다", () => {
  assert.equal(clientIp(request({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" })), "203.0.113.7");
  assert.equal(clientIp(request({ "x-forwarded-for": "1.2.3.4" })), "unknown");
});

test("IPv6는 /64 단위로 묶어 주소를 바꿔 가며 제한을 피하지 못한다", () => {
  const ip = (value: string) => clientIp(request({ "x-real-ip": value }));
  assert.equal(ip("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), ip("2001:0DB8:0001:0002::1"));
  assert.notEqual(ip("2001:db8:1:2::1"), ip("2001:db8:1:3::1"));
  assert.equal(ip("2001:db8::1"), ip("2001:db8:0:0:ffff::"));
  assert.equal(ip("::ffff:203.0.113.7"), "203.0.113.7");
  assert.equal(ip("203.0.113.7"), "203.0.113.7");
});

test("IP 해시는 원문이 없고 비밀값에 따라 달라진다", () => {
  process.env.IP_HASH_SECRET = "first-secret-0123456789";
  const first = clientIpHash(request({ "x-real-ip": "203.0.113.7" }));
  assert.match(first, /^[0-9a-f]{64}$/);
  assert.equal(first, hashIp("203.0.113.7"));
  process.env.IP_HASH_SECRET = "second-secret-0123456789";
  assert.notEqual(hashIp("203.0.113.7"), first);
});

test("운영에서 비밀값이 없으면 실패한다", () => {
  const env = process.env as Record<string, string | undefined>;
  const before = env.NODE_ENV;
  delete env.IP_HASH_SECRET;
  env.NODE_ENV = "production";
  assert.throws(() => hashIp("203.0.113.7"));
  env.NODE_ENV = before;
});

test("토큰 확인", () => {
  const token = newToken();
  assert.equal(token.length, 43);
  assert.ok(tokenMatches(token, sha256(token)));
  assert.ok(!tokenMatches(newToken(), sha256(token)));
  assert.ok(!tokenMatches(undefined, sha256(token)));
});
