import assert from "node:assert/strict";
import { test } from "node:test";
import { apiHandler, json } from "../lib/server/http.ts";
import { clientIp, dailyIpLimit } from "../lib/server/rate-limit.ts";

// KST 2026-12-19 23:59 / 2026-12-20 00:00
const beforeMidnight = new Date("2026-12-19T14:59:00Z");
const afterMidnight = new Date("2026-12-19T15:00:00Z");

const request = (headers: Record<string, string>) => new Request("http://localhost/", { headers });
const from = (ip: string) => request({ "x-real-ip": ip });

test("한도까지만 받고 KST 자정에 초기화한다", () => {
  const limit = dailyIpLimit(2);
  limit(from("203.0.113.7"), beforeMidnight);
  limit(from("203.0.113.7"), beforeMidnight);
  assert.throws(() => limit(from("203.0.113.7"), beforeMidnight));
  assert.doesNotThrow(() => limit(from("203.0.113.8"), beforeMidnight), "다른 주소는 따로 센다");
  assert.doesNotThrow(() => limit(from("203.0.113.7"), afterMidnight));
});

test("기억하는 주소 수가 정해진 개수를 넘지 않는다", () => {
  const limit = dailyIpLimit(1, 2);
  limit(from("10.0.0.1"));
  limit(from("10.0.0.2"));
  limit(from("10.0.0.3"));
  assert.doesNotThrow(() => limit(from("10.0.0.1")), "가장 먼저 온 주소를 잊었다");
  assert.throws(() => limit(from("10.0.0.3")), "최근 주소는 남아 있다");
});

test("초과 요청은 429", async () => {
  const limit = dailyIpLimit(1);
  const handler = apiHandler((request) => {
    limit(request);
    return json({ ok: true });
  });
  assert.equal((await handler(from("203.0.113.7"), undefined)).status, 200);
  const second = await handler(from("203.0.113.7"), undefined);
  assert.equal(second.status, 429);
  assert.equal((await second.json()).error.code, "rate_limited");
});

test("X-Real-IP만 사용한다", () => {
  assert.equal(clientIp(request({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" })), "203.0.113.7");
  assert.equal(clientIp(request({ "x-forwarded-for": "1.2.3.4" })), "unknown");
});

test("IPv6는 /64 단위로 묶어 주소를 바꿔 가며 제한을 피하지 못한다", () => {
  const ip = (value: string) => clientIp(from(value));
  assert.equal(ip("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), ip("2001:0DB8:0001:0002::1"));
  assert.notEqual(ip("2001:db8:1:2::1"), ip("2001:db8:1:3::1"));
  assert.equal(ip("2001:db8::1"), ip("2001:db8:0:0:ffff::"));
  assert.equal(ip("::ffff:203.0.113.7"), "203.0.113.7");
  assert.equal(ip("203.0.113.7"), "203.0.113.7");
});
