import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { addSaved, clearSaved, parseSaved, readSaved, removeSaved, restoreSaved } from "../lib/play/saved.ts";
import { clearOutcome, parseOutcome, readOutcome, reopenOutcome, saveOutcome } from "../lib/play/store.ts";

/** 브라우저의 저장소 흉내. blocked면 쓸 때마다 던진다. */
function fakeStorage(blocked = false) {
  const data = new Map<string, string>();
  const guard = () => {
    if (blocked) throw new Error("blocked");
  };
  return {
    data,
    getItem: (key: string) => (guard(), data.get(key) ?? null),
    setItem: (key: string, value: string) => (guard(), void data.set(key, value)),
    removeItem: (key: string) => (guard(), void data.delete(key)),
  };
}
function install(blocked = false) {
  const [session, local] = [fakeStorage(blocked), fakeStorage(blocked)];
  Object.defineProperty(globalThis, "sessionStorage", { value: session, configurable: true });
  Object.defineProperty(globalThis, "localStorage", { value: local, configurable: true });
  return { session, local };
}

const DEC_22 = new Date("2026-12-22T23:30:00+09:00");
const DEC_23 = new Date("2026-12-23T00:30:00+09:00");
const saved = () => parseSaved(readSaved());

beforeEach(() => {
  install();
  clearSaved();
});

test("끝낸 결과는 key와 날짜만 보관함에 남는다", () => {
  const { local } = install();
  saveOutcome("a", { key: "r1", reason: { question: "비밀 질문", choice: "비밀 답" } });
  const [entry] = saved();
  assert.deepEqual(Object.keys(entry).sort(), ["date", "key", "slug"]);
  assert.doesNotMatch(JSON.stringify([...local.data]), /비밀/);
});

test("새것이 앞에 오고, 같은 결과는 하나로 합치며 날짜는 한국 시간이다", () => {
  addSaved("a", "r1", DEC_22);
  addSaved("a", "r2", DEC_22);
  addSaved("b", "r1", DEC_22);
  addSaved("a", "r1", DEC_23);
  assert.deepEqual(saved(), [
    { slug: "a", key: "r1", date: "2026-12-23" },
    { slug: "b", key: "r1", date: "2026-12-22" },
    { slug: "a", key: "r2", date: "2026-12-22" },
  ]);
});

test("하나 지우기, 모두 지우기, 되돌리기", () => {
  addSaved("a", "r1", DEC_22);
  addSaved("b", "r1", DEC_22);
  const before = readSaved();
  removeSaved("b", "r1");
  assert.deepEqual(saved().map((entry) => entry.slug), ["a"]);
  restoreSaved(before);
  assert.deepEqual(saved().map((entry) => entry.slug), ["b", "a"]);
  clearSaved();
  assert.equal(readSaved(), null);
});

test("깨진 보관함은 읽히는 것만 쓴다", () => {
  for (const broken of [null, "", "{", "7", "{}"]) assert.deepEqual(parseSaved(broken), []);
  const good = { slug: "a", key: "r1", date: "2026-12-22" };
  const raw = JSON.stringify([null, 3, { slug: "a" }, { ...good, date: "어제" }, { ...good, extra: 1 }]);
  assert.deepEqual(parseSaved(raw), [good]);
});

test("저장소가 막혀도 창이 열려 있는 동안은 모이고 지워진다", () => {
  const { local } = install(true);
  addSaved("a", "r1", DEC_22);
  assert.equal(saved().length, 1);
  assert.equal(local.data.size, 0);
  clearSaved();
  assert.deepEqual(saved(), []);
});

test("보관함에서 열면 내 결과가 된다. 방금 나온 결과의 이유는 지키고, 보관 날짜는 바뀌지 않는다", () => {
  const reason = { question: "q", choice: "c" };
  addSaved("a", "old", DEC_22);
  const list = readSaved();
  clearOutcome("a");
  reopenOutcome("a", "old");
  assert.deepEqual(parseOutcome(readOutcome("a")), { key: "old" });
  assert.equal(readSaved(), list);

  saveOutcome("a", { key: "new", reason });
  reopenOutcome("a", "new");
  assert.deepEqual(parseOutcome(readOutcome("a")), { key: "new", reason });
});
