import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, apiHandler, json, readJsonObject } from "../lib/server/http.ts";

const JSON_TYPE = { "content-type": "application/json" };
const post = (body: string) => new Request("http://localhost/api", { method: "POST", headers: JSON_TYPE, body });
const echo = apiHandler(async (request) => json(await readJsonObject(request, 20)));

test("정상 본문", async () => {
  const response = await echo(post('{"a":1}'), undefined);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { a: 1 });
});

test("크기 초과는 413 (바이트 기준)", async () => {
  const response = await echo(post(JSON.stringify({ a: "가나다라마바" })), undefined);
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error.code, "body_too_large");
});

test("content-length 없이 흘려 보내도 413", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(15));
      controller.enqueue(new Uint8Array(15));
      controller.close();
    },
  });
  const init = { method: "POST", headers: JSON_TYPE, body, duplex: "half" } as RequestInit;
  const request = new Request("http://localhost/api", init);
  assert.equal((await echo(request, undefined)).status, 413);
});

test("JSON이 아니거나 객체가 아니면 400", async () => {
  assert.equal((await echo(post("{"), undefined)).status, 400);
  assert.equal((await echo(post("[1]"), undefined)).status, 400);
});

test("JSON이라고 밝히지 않은 요청은 415 (다른 사이트의 폼 전송 차단)", async () => {
  for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data", ""]) {
    const request = new Request("http://localhost/api", { method: "POST", headers: { "content-type": type }, body: "{}" });
    assert.equal((await echo(request, undefined)).status, 415, type);
  }
  const charset = { "content-type": "Application/JSON; charset=utf-8" };
  const ok = new Request("http://localhost/api", { method: "POST", headers: charset, body: "{}" });
  assert.equal((await echo(ok, undefined)).status, 200);
});

test("ApiError와 예상 밖 예외", async (t) => {
  const failing = apiHandler(() => {
    throw new ApiError(429, "rate_limited", "x");
  });
  assert.equal((await failing(post(""), undefined)).status, 429);

  t.mock.method(console, "error", () => {});
  const broken = apiHandler(() => {
    throw new Error("secret detail");
  });
  const response = await broken(post(""), undefined);
  assert.equal(response.status, 500);
  assert.ok(!(await response.text()).includes("secret"));
});
