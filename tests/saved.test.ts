import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { addSaved, clearSaved, lookUp, parseSaved, readSaved, removeSaved, restoreSaved } from "../lib/play/saved.ts";
import { clearOutcome, ownResult, readOutcome, saveOutcome, setOutcome } from "../lib/play/store.ts";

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
  addSaved({ slug: "a", key: "r1" }, DEC_22);
  addSaved({ slug: "a", key: "r2" }, DEC_22);
  addSaved({ slug: "b", key: "r1" }, DEC_22);
  addSaved({ slug: "a", key: "r1" }, DEC_23);
  assert.deepEqual(saved(), [
    { slug: "a", key: "r1", date: "2026-12-23" },
    { slug: "b", key: "r1", date: "2026-12-22" },
    { slug: "a", key: "r2", date: "2026-12-22" },
  ]);
});

test("하나 지우기, 모두 지우기, 되돌리기", () => {
  addSaved({ slug: "a", key: "r1" }, DEC_22);
  addSaved({ slug: "b", key: "r1" }, DEC_22);
  const before = readSaved();
  removeSaved({ slug: "b", key: "r1" });
  assert.deepEqual(saved().map((entry) => entry.slug), ["a"]);
  restoreSaved(before);
  assert.deepEqual(saved().map((entry) => entry.slug), ["b", "a"]);
  clearSaved();
  assert.equal(readSaved(), null);
});

test("깨진 보관함은 읽히는 것만 쓴다", () => {
  for (const broken of [null, "", "{", "7", "{}"]) assert.deepEqual(parseSaved(broken), []);
  const good = { slug: "a", key: "r1", date: "2026-12-22" };
  const raw = JSON.stringify([null, 3, { slug: "a" }, { ...good, extra: 1 }]);
  assert.deepEqual(parseSaved(raw), [good]);
  for (const date of ["어제", "2026-99-99", "2026-02-30", "2026-1-2", 20261222]) {
    assert.deepEqual(parseSaved(JSON.stringify([{ ...good, date }])), [], String(date));
  }
  assert.deepEqual(parseSaved(JSON.stringify([{ ...good, score: 13 }, { ...good, score: "13" }])), [{ ...good, score: 13 }, good]);
});

test("저장소가 막혀도 창이 열려 있는 동안은 모이고 지워진다", () => {
  const { local } = install(true);
  addSaved({ slug: "a", key: "r1" }, DEC_22);
  assert.equal(saved().length, 1);
  assert.equal(local.data.size, 0);
  clearSaved();
  assert.deepEqual(saved(), []);
});

test("이 탭에서 나왔거나 보관함에 있으면 내 결과다. 방금 나온 결과에는 이유가 있다", () => {
  const reason = { question: "q", choice: "c" };
  const own = (key: string) => ownResult("a", key, readOutcome("a"), readSaved());
  clearOutcome("a");
  addSaved({ slug: "a", key: "old" }, DEC_22);
  assert.deepEqual(own("old"), { key: "old", savedOn: "2026-12-22" });
  assert.equal(readOutcome("a"), null, "보관함을 열어 봐도 다시 푸는 중의 기록이 그대로다");
  assert.equal(own("friend"), null);
  assert.equal(ownResult("b", "old", readOutcome("b"), readSaved()), null, "다른 콘텐츠의 같은 key");

  saveOutcome("a", { key: "new", reason });
  assert.deepEqual(own("new"), { key: "new", reason });
  assert.equal(own("old")?.savedOn, "2026-12-22", "앞의 결과도 내 것이다");
});

test("친구 대신 본 결과는 보관함에 넣지 않는다", () => {
  saveOutcome("a", { key: "mine" });
  setOutcome("a", { key: "theirs", friend: true });
  assert.deepEqual(ownResult("a", "theirs", readOutcome("a"), readSaved()), { key: "theirs", friend: true });
  assert.deepEqual(saved().map((entry) => entry.key), ["mine"]);
});

test("모의고사는 맞힌 개수가 보관함까지 남고, 다시 풀면 새 개수로 바뀐다", () => {
  saveOutcome("a", { key: "r1", score: 13 });
  assert.equal(saved()[0].score, 13);
  clearOutcome("a");
  assert.equal(ownResult("a", "r1", readOutcome("a"), readSaved())?.score, 13);
  saveOutcome("a", { key: "r1", score: 12 });
  assert.deepEqual(saved().map((entry) => entry.score), [12]);
});

test("객체에 처음부터 있는 이름은 찾은 것으로 치지 않는다", () => {
  const catalog = Object.fromEntries([["a", 1]]);
  assert.equal(lookUp(catalog, "a"), 1);
  for (const name of ["constructor", "toString", "__proto__", "hasOwnProperty"]) assert.equal(lookUp(catalog, name), undefined, name);
});

test("같은 결과라도 내가 맞힌 것과 친구가 맞힌 것은 따로 남는다", () => {
  addSaved({ slug: "pick", key: "r2" }, DEC_22);
  addSaved({ slug: "pick", key: "r2", byFriend: true }, DEC_22);
  addSaved({ slug: "pick", key: "r2" }, DEC_23);
  assert.deepEqual(saved(), [
    { slug: "pick", key: "r2", date: "2026-12-23" },
    { slug: "pick", key: "r2", date: "2026-12-22", byFriend: true },
  ]);
  removeSaved({ slug: "pick", key: "r2" });
  assert.deepEqual(saved(), [{ slug: "pick", key: "r2", date: "2026-12-22", byFriend: true }]);
});
