import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdFree } from "../lib/ads.ts";

const items = { "fortune-2027": "fortune", "pick-me": "pick" } as const;
const free = (pathname: string, search = "") => isAdFree(pathname, search, items);

test("생년월일 칸이 있는 운세는 모든 화면에서 광고를 막는다", () => {
  assert.ok(free("/t/fortune-2027"));
  assert.ok(free("/t/fortune-2027/play"));
  assert.ok(free("/t/fortune-2027/r/green-light"));
});

test("맞히기는 주소에 코드가 붙는 화면에서만 막는다", () => {
  assert.ok(free("/t/pick-me/play", "?p=abc"));
  assert.ok(free("/t/pick-me/r/all", "?s=abc"));
  assert.ok(!free("/t/pick-me"));
  assert.ok(!free("/t/pick-me/r/all"));
});

test("다른 화면은 막지 않는다", () => {
  for (const pathname of ["/", "/saved", "/t/dopamine", "/t/dopamine/r/monk", "/fortune-2027"]) assert.ok(!free(pathname), pathname);
});
