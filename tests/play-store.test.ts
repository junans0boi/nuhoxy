import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import {
  clearAnswers,
  ownResult,
  ownScript,
  parseAnswers,
  parseOutcome,
  readAnswers,
  readOutcome,
  saveAnswers,
  saveOutcome,
  subscribe,
  WAIT_ATTRIBUTE,
} from "../lib/play/store.ts";

test("저장된 답은 콘텐츠와 맞는 데까지만 쓴다", () => {
  const counts = [4, 3, 2];
  assert.deepEqual(parseAnswers("[3,2,1]", counts), [3, 2, 1]);
  assert.deepEqual(parseAnswers("[3,2]", counts), [3, 2]);
  assert.deepEqual(parseAnswers("[3,3,1]", counts), [3], "보기 수가 줄었다");
  assert.deepEqual(parseAnswers("[1,1,1,1]", counts), [1, 1, 1], "문항 수가 줄었다");
  assert.deepEqual(parseAnswers('["1",null]', counts), []);
  for (const broken of [null, "", "{", "7", "null"]) assert.deepEqual(parseAnswers(broken, counts), []);
});

test("깨진 결과는 없는 것으로 본다", () => {
  assert.deepEqual(parseOutcome('{"key":"a","reason":{"question":"q","choice":"c"}}'), { key: "a", reason: { question: "q", choice: "c" } });
  assert.deepEqual(parseOutcome('{"key":"a","reason":{"question":1}}'), { key: "a" });
  for (const broken of [null, "{", '{"key":1}', "[]"]) assert.equal(parseOutcome(broken), null);
});

test("저장소가 막혀도 메모리로 이어지고, 바뀌면 알린다", () => {
  for (const name of ["sessionStorage", "localStorage"]) Object.defineProperty(globalThis, name, { value: undefined, configurable: true });
  let calls = 0;
  const unsubscribe = subscribe(() => calls++);
  saveAnswers("a", [1, 2]);
  saveOutcome("a", { key: "r1" });
  assert.equal(readAnswers("a"), "[1,2]");
  assert.equal(readAnswers("b"), null, "콘텐츠끼리 섞이지 않는다");
  clearAnswers("a");
  assert.equal(readAnswers("a"), null);
  assert.equal(parseOutcome(readOutcome("a"))?.key, "r1", "답을 지워도 결과는 남는다");
  assert.equal(calls, 4, "답, 결과, 보관함, 답 지우기");
  unsubscribe();
  saveAnswers("a", [0]);
  assert.equal(calls, 4);
});

test("결과 화면의 인라인 스크립트는 이 기기에서 나온 결과일 때만 종이를 숨긴다", () => {
  /** 저장소 값을 넣고 스크립트를 돌려 종이에 붙은 표시를 돌려준다. */
  const run = (slug: string, key: string, session: Record<string, string>, local: Record<string, string>) => {
    const marks: string[] = [];
    const storage = (values: Record<string, string>) => ({ getItem: (name: string) => values[name] ?? null });
    const parentElement = { setAttribute: (name: string) => marks.push(name) };
    runInNewContext(ownScript(slug, key), { sessionStorage: storage(session), localStorage: storage(local), document: { currentScript: { parentElement } } });
    return marks;
  };
  const outcome = { "play:outcome:a": JSON.stringify({ key: "x", reason: { question: "q", choice: "c" } }) };
  const saved = { "play:saved": JSON.stringify([{ slug: "a", key: "y", date: "2026-12-23" }]) };
  const cases: [string, string, Record<string, string>, Record<string, string>][] = [
    ["a", "x", outcome, {}],
    ["a", "y", {}, saved],
    ["a", "z", outcome, saved],
    ["b", "x", outcome, saved],
    ["a", "x", {}, {}],
    ["a", "x", { "play:outcome:a": "{" }, { "play:saved": "깨짐" }],
  ];
  for (const [slug, key, session, local] of cases) {
    // React가 정하는 것(ownResult)과 같은 답이다. 깨진 값에도 멈추지 않는다.
    const own = ownResult(slug, key, session[`play:outcome:${slug}`] ?? null, local["play:saved"] ?? null) !== null;
    assert.deepEqual(run(slug, key, session, local), own ? [WAIT_ATTRIBUTE] : [], `${slug}/${key}`);
  }
  // 저장소를 못 읽어도 멈추지 않고 숨기지 않는다.
  assert.doesNotThrow(() => runInNewContext(ownScript("a", "x"), { document: {} }));
  assert.ok(!ownScript("</script>", "x").includes("</script>"));
});
