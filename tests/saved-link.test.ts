import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { beforeEach, test } from "node:test";
import type { Item } from "../lib/content/types.ts";
import { clearSaved, lookUp, parseSaved, readSaved, replaceSaved, type SavedResult } from "../lib/play/saved.ts";
import { decodeSavedLink, encodeSavedLink, importSavedLink, type Known, LINK_LIMIT, mergeSaved } from "../lib/play/saved-link.ts";

const NOW = new Date("2026-12-23T12:00:00+09:00");

/** 모의고사 exam-week의 r3은 5~8개, 맞히기 pick-me가 있다. 나머지는 평범한 결과다. */
const CATALOG: Record<string, { pick?: boolean; results: Record<string, { range?: { total: number; from: number; to: number } }> }> = {
  dopamine: { results: { "thumb-runner": {}, rerun: {} } },
  "exam-week": { results: { r3: { range: { total: 12, from: 5, to: 8 } }, r4: { range: { total: 12, from: 9, to: 12 } } } },
  "pick-me": { pick: true, results: { "sharp-guess": {}, "saw-yours": {} } },
};
const known: Known = (slug, key) => {
  const item = lookUp(CATALOG, slug);
  const result = item && lookUp(item.results, key);
  return result && { pick: item.pick, range: result.range };
};
const decode = (text: string) => decodeSavedLink(text, known, NOW);

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", { value: fakeStorage(), configurable: true });
  clearSaved();
});

const SAMPLE: SavedResult[] = [
  { slug: "pick-me", key: "sharp-guess", date: "2026-12-23", byFriend: true },
  { slug: "exam-week", key: "r3", date: "2026-12-23", score: 7 },
  { slug: "pick-me", key: "sharp-guess", date: "2026-12-22" },
  { slug: "dopamine", key: "thumb-runner", date: "2026-12-20" },
  { slug: "dopamine", key: "rerun", date: "2026-01-01" },
];

test("담았다 읽으면 같은 목록이다", () => {
  const text = encodeSavedLink(SAMPLE);
  assert.match(text, /^1[A-Za-z0-9_-]+$/);
  assert.deepEqual(decode(text), SAMPLE);
  assert.equal(encodeSavedLink([]), "1");
  assert.deepEqual(decode("1"), []);
});

test("모르는 콘텐츠·결과, 오늘보다 뒤의 날짜는 버리고, 범위 밖의 개수와 맞히기가 아닌 편의 친구 표시는 뺀다", () => {
  const text = encodeSavedLink([
    { slug: "gone", key: "r1", date: "2026-12-01" },
    { slug: "dopamine", key: "gone", date: "2026-12-01" },
    { slug: "dopamine", key: "rerun", date: "2026-12-24" },
    { slug: "dopamine", key: "thumb-runner", date: "2026-12-02", byFriend: true },
    { slug: "exam-week", key: "r3", date: "2026-12-02", score: 9 },
    { slug: "exam-week", key: "r4", date: "2026-12-02", score: 12 },
  ]);
  assert.deepEqual(decode(text), [
    { slug: "dopamine", key: "thumb-runner", date: "2026-12-02" },
    { slug: "exam-week", key: "r3", date: "2026-12-02" },
    { slug: "exam-week", key: "r4", date: "2026-12-02", score: 12 },
  ]);
  // 개수만 있고 등급 범위가 없는 편
  assert.deepEqual(decode("1dopamineKrerunD9wS3"), [{ slug: "dopamine", key: "rerun", date: "2026-12-23" }]);
});

test("망가지거나 고쳐 쓴 링크는 읽지 않거나 읽히는 칸만 쓴다", () => {
  for (const broken of ["", "2dopamineKrerunD9w", "1dopamine KrerunD9w", "1dopamine%4BrerunD9w", "1한글", "1dopamine.KrerunD9w", "x".repeat(20_000)]) {
    assert.equal(decode(broken), null, broken.slice(0, 30));
  }
  // 칸이 틀린 덩어리만 버린다.
  assert.deepEqual(decode("1dopamineKrerun_dopamineKthumb-runnerD9w_KrerunD1_dopamine_dopamineKrerunDzzzzz_DopamineKrerunD1"), [
    { slug: "dopamine", key: "thumb-runner", date: "2026-12-23" },
  ]);
  // 큰 숫자: 먼 미래의 날짜와 범위 밖 개수
  assert.deepEqual(decode("1dopamineKrerunDzzzz_exam-weekKr3D9wSzz"), [{ slug: "exam-week", key: "r3", date: "2026-12-23" }]);
  // 객체에 처음부터 있는 이름
  for (const name of ["constructor", "tostring", "valueof", "proto"]) {
    assert.deepEqual(decode(`1${name}Kr1D1_dopamineK${name}D1`), [], name);
  }
  assert.deepEqual(decode("1__proto__"), []);
});

test("아주 긴 링크도 금방 끝난다", () => {
  const long = `1dopamine${"KrerunD1".repeat(1_990)}`;
  const started = performance.now();
  assert.equal(decode(long)?.length, 1);
  assert.equal(decode(`${long}!`), null);
  assert.deepEqual(decode(`1${"a".repeat(15_000)}`), []);
  assert.ok(performance.now() - started < 200);
});

test("한 링크에서 가져오는 결과는 새것부터 200개까지", () => {
  const many: Record<string, Record<string, object>> = {};
  const entries: SavedResult[] = [];
  for (let i = 0; i < 250; i++) {
    (many[`s${i % 10}`] ??= {})[`k${i}`] = {};
    entries.push({ slug: `s${i % 10}`, key: `k${i}`, date: new Date(Date.UTC(2026, 11, 23) - i * 86_400_000).toISOString().slice(0, 10) });
  }
  const manyKnown: Known = (slug, key) => (lookUp(many, slug) && lookUp(many[slug], key) ? {} : undefined);
  assert.equal(decodeSavedLink(encodeSavedLink(entries), manyKnown, NOW)?.length, LINK_LIMIT);
  // 담을 때 자르지 않은 링크를 손으로 만들어도 200개에서 멈춘다.
  const loose: Known = (slug) => (slug === "s0" ? {} : undefined);
  const flood = `1s0${Array.from({ length: 300 }, (_, i) => `Kx${i}D1`).join("")}`;
  assert.equal(decodeSavedLink(flood, loose, NOW)?.length, LINK_LIMIT);
});

test("합치면 같은 결과는 하나, 날짜가 새로운 쪽을 따르고 새것부터 놓인다", () => {
  const local: SavedResult[] = [
    { slug: "exam-week", key: "r3", date: "2026-12-21", score: 6 },
    { slug: "pick-me", key: "sharp-guess", date: "2026-12-20" },
    { slug: "dopamine", key: "rerun", date: "2026-12-10" },
  ];
  const incoming: SavedResult[] = [
    { slug: "exam-week", key: "r3", date: "2026-12-22", score: 8 },
    { slug: "pick-me", key: "sharp-guess", date: "2026-12-20", byFriend: true },
    { slug: "pick-me", key: "sharp-guess", date: "2026-12-19" },
    { slug: "dopamine", key: "thumb-runner", date: "2026-12-15" },
  ];
  const { list, added } = mergeSaved(local, incoming);
  assert.equal(added, 2);
  assert.deepEqual(list, [
    { slug: "exam-week", key: "r3", date: "2026-12-22", score: 8 },
    { slug: "pick-me", key: "sharp-guess", date: "2026-12-20" },
    { slug: "pick-me", key: "sharp-guess", date: "2026-12-20", byFriend: true },
    { slug: "dopamine", key: "thumb-runner", date: "2026-12-15" },
    { slug: "dopamine", key: "rerun", date: "2026-12-10" },
  ]);
  assert.deepEqual(mergeSaved(list, incoming), { list, added: 0 });
});

test("링크를 열면 보관함에 합치고, 다시 열면 더할 것이 없다. 모르는 결과는 이 브라우저에 있던 것만 남는다", () => {
  replaceSaved([{ slug: "preview-only", key: "r1", date: "2026-12-01" }]);
  const text = encodeSavedLink(SAMPLE);
  assert.deepEqual(importSavedLink(text, known, NOW), { found: 5, added: 5 });
  const after = readSaved();
  assert.deepEqual(parseSaved(after).map((entry) => entry.slug), ["pick-me", "exam-week", "pick-me", "dopamine", "preview-only", "dopamine"]);
  assert.deepEqual(importSavedLink(text, known, NOW), { found: 5, added: 0 });
  assert.equal(readSaved(), after);
  assert.equal(importSavedLink("garbage", known, NOW), null);
  assert.equal(readSaved(), after);
});

test("보관함 30개를 담은 링크의 길이", async () => {
  const dir = new URL("../content/items/", import.meta.url);
  const items = await Promise.all(
    readdirSync(dir).map(async (file) => (await import(new URL(file, dir).href)).default as Item),
  );
  // 콘텐츠마다 이름이 가장 긴 결과 둘, 날짜는 하루씩 다르게
  const entries: SavedResult[] = items.flatMap((item) =>
    [...item.results].sort((a, b) => b.key.length - a.key.length).slice(0, 2).map(({ key }) => ({ slug: item.slug, key, date: "" })),
  ).slice(0, 30).map((entry, i) => ({ ...entry, date: new Date(Date.UTC(2026, 11, 23) - i * 86_400_000).toISOString().slice(0, 10) }));
  assert.equal(entries.length, 30);
  const url = `https://example.com/saved#${encodeSavedLink(entries)}`;
  // 2026-12-23 기준 콘텐츠로 # 뒤 641자. 같은 글을 base64url로 한 번 더 감싸면 855자, 목록 JSON을 감싸면 2507자다.
  assert.ok(url.length < 1_000, String(url.length));
});
