/** 가짜 클라이언트로 Notion 행 → 테스트 변환을 확인한다. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { loadNotionContent, mergeTests, type NotionClient, parseWeights } from "../lib/tests/notion.ts";

const title = (value: string) => ({ type: "title", title: [{ plain_text: value }] });
const rich = (value: string) => ({ type: "rich_text", rich_text: value ? [{ plain_text: value }] : [] });
const select = (value: string) => ({ type: "select", select: { name: value } });
const num = (value: number) => ({ type: "number", number: value });

const testRow = (slug: string, state: string) => ({
  properties: {
    제목: title(`너 혹시 ${slug}?`),
    slug: rich(slug),
    부제: rich("부제"),
    상태: select(state),
    카테고리: select("놀이"),
    "인트로 문구": rich("인트로"),
    "시즌 여부": { type: "checkbox", checkbox: true },
  },
});
const questionRow = (slug: string, order: number, label: string) => ({
  properties: {
    문항: title(label),
    테스트: rich(slug),
    순서: num(order),
    "보기 A": rich("가"),
    "가중치 A": rich("x:2"),
    "보기 B": rich("나"),
    "가중치 B": rich("y:2, x:1"),
    "보기 C": rich(""),
  },
});
const resultRow = (slug: string, order: number, key: string) => ({
  properties: {
    제목: title(`${key} 유형`),
    테스트: rich(slug),
    순서: num(order),
    "결과 키": rich(key),
    설명: rich("설명"),
    펀치라인: rich("일침"),
  },
});

/** 한 번에 한 행씩 돌려줘 페이지 넘김까지 확인한다. */
function fakeClient(databases: Record<string, unknown[]>): NotionClient {
  return {
    databases: {
      async query({ database_id, start_cursor }) {
        const rows = databases[database_id];
        if (!rows) throw new Error("object_not_found");
        const at = Number(start_cursor ?? 0);
        const more = at + 1 < rows.length;
        return { results: rows.slice(at, at + 1), has_more: more, next_cursor: more ? String(at + 1) : null };
      },
    },
  };
}

const env = { NOTION_TOKEN: "t", NOTION_TESTS_DB_ID: "T", NOTION_QUESTIONS_DB_ID: "Q", NOTION_RESULTS_DB_ID: "R" };

async function load(databases: Record<string, unknown[]>, variables: Record<string, string> = env) {
  const warnings: string[] = [];
  const content = await loadNotionContent(
    variables,
    () => fakeClient(databases),
    (message) => warnings.push(message),
  );
  return { content, warnings };
}

test("행을 테스트로 바꾸고 순서를 따른다", async () => {
  const { content, warnings } = await load({
    T: [testRow("new-one", "공개")],
    Q: [questionRow("new-one", 2, "둘째"), questionRow("new-one", 1, "첫째"), questionRow("other", 1, "남의 것")],
    R: [resultRow("new-one", 2, "y"), resultRow("new-one", 1, "x")],
  });
  assert.deepEqual(warnings, []);
  const [made] = content!.tests;
  assert.equal(made.slug, "new-one");
  assert.equal(made.season, true);
  assert.equal(made.color, "#9AD600");
  assert.equal(made.shareText, made.title);
  assert.deepEqual(made.questions.map((question) => question.text), ["첫째", "둘째"]);
  assert.deepEqual(made.questions[0].choices[1], { text: "나", weights: { y: 2, x: 1 } });
  assert.equal(made.questions[0].choices.length, 2);
  assert.deepEqual(made.results.map((result) => result.key), ["x", "y"]);
  assert.equal(made.results[0].shareText, "나는 x 유형 나왔어. 너는?");
});

test("같은 slug는 덮어쓰고, 새 slug는 더하고, 숨김은 빼고, 초안은 무시한다", async () => {
  const [first, second, third] = LOCAL_TESTS;
  const rows = (slug: string) => ({
    Q: [questionRow(slug, 1, "문항"), questionRow(slug, 2, "문항2")],
    R: [resultRow(slug, 1, "x"), resultRow(slug, 2, "y")],
  });
  const a = rows(first.slug);
  const b = rows("extra");
  const { content } = await load({
    T: [testRow(first.slug, "공개"), testRow("extra", "공개"), testRow(second.slug, "숨김"), testRow(third.slug, "초안")],
    Q: [...a.Q, ...b.Q],
    R: [...a.R, ...b.R],
  });
  const merged = mergeTests(LOCAL_TESTS, content);
  assert.equal(merged[0].title, `너 혹시 ${first.slug}?`);
  assert.equal(merged.at(-1)!.slug, "extra");
  assert.ok(!merged.some((item) => item.slug === second.slug));
  assert.equal(merged.find((item) => item.slug === third.slug), third);
});

test("잘못된 테스트는 반영하지 않고 로컬 내용을 남긴다", async () => {
  const slug = LOCAL_TESTS[0].slug;
  const { content, warnings } = await load({
    T: [testRow(slug, "공개")],
    Q: [questionRow(slug, 1, "문항")],
    R: [resultRow(slug, 1, "x")], // y가 없다
  });
  assert.equal(warnings.length, 1);
  assert.equal(mergeTests(LOCAL_TESTS, content)[0], LOCAL_TESTS[0]);
});

test("읽기에 실패하거나 설정이 모자라면 경고하고 로컬로 빌드한다", async () => {
  const failed = await load({});
  assert.equal(failed.content, null);
  assert.match(failed.warnings[0], /object_not_found/);

  const partial = await load({}, { NOTION_TOKEN: "t" });
  assert.equal(partial.content, null);
  assert.equal(partial.warnings.length, 1);

  const unset = await load({}, {});
  assert.deepEqual(unset, { content: null, warnings: [] });
  assert.equal(mergeTests(LOCAL_TESTS, null).length, LOCAL_TESTS.length);
});

test("가중치 표기", () => {
  assert.deepEqual(parseWeights("a:2, b , c:0.5"), { a: 2, b: 1, c: 0.5 });
  assert.deepEqual(parseWeights(""), {});
  assert.ok(Number.isNaN(parseWeights("a:").a));
});
