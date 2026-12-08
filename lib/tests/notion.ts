/**
 * Notion CMS 읽기(D6). 빌드 전에 scripts/sync-content.ts가 부른다.
 * 데이터베이스 속성 이름과 쓰는 법은 docs/notion.md.
 */
import { validateTest } from "./engine.ts";
import type { Choice, Question, Result, Test } from "./types.ts";

/** @notionhq/client 2.x의 Client에서 쓰는 부분만 */
export interface NotionClient {
  databases: {
    query(args: { database_id: string; start_cursor?: string; page_size?: number }): Promise<{
      results: unknown[];
      has_more: boolean;
      next_cursor: string | null;
    }>;
  };
}

export interface NotionIds {
  tests: string;
  questions: string;
  results: string;
}

export interface NotionContent {
  /** 로컬 콘텐츠를 덮어쓰거나 새로 더할 테스트 */
  tests: Test[];
  /** 상태가 "숨김"인 slug */
  hidden: string[];
}

type Property = {
  type?: string;
  title?: { plain_text?: string }[];
  rich_text?: { plain_text?: string }[];
  select?: { name?: string } | null;
  status?: { name?: string } | null;
  number?: number | null;
  checkbox?: boolean;
};
type Properties = Record<string, Property | undefined>;

function text(properties: Properties, name: string): string {
  const property = properties[name];
  switch (property?.type) {
    case "title":
    case "rich_text":
      return (property[property.type] ?? []).map((part) => part.plain_text ?? "").join("").trim();
    case "select":
    case "status":
      return property[property.type]?.name?.trim() ?? "";
    case "number":
      return property.number?.toString() ?? "";
    default:
      return "";
  }
}

async function rows(client: NotionClient, databaseId: string): Promise<Properties[]> {
  const all: Properties[] = [];
  let cursor: string | undefined;
  do {
    const page = await client.databases.query({ database_id: databaseId, start_cursor: cursor, page_size: 100 });
    for (const row of page.results) {
      const { properties } = row as { properties?: Properties };
      if (properties) all.push(properties);
    }
    cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return all;
}

const byOrder = (a: Properties, b: Properties) =>
  (a["순서"]?.number ?? Number.MAX_SAFE_INTEGER) - (b["순서"]?.number ?? Number.MAX_SAFE_INTEGER);

/** "loop:2, dawn:1" → { loop: 2, dawn: 1 }. 점수를 생략하면 1점 */
export function parseWeights(value: string): Record<string, number> {
  const weights: Record<string, number> = {};
  for (const part of value.split(",")) {
    const [key, weight] = part.split(":").map((piece) => piece.trim());
    if (key) weights[key] = weight === undefined ? 1 : Number(weight || Number.NaN);
  }
  return weights;
}

function toQuestion(properties: Properties): Question {
  const choices: Choice[] = [];
  for (const letter of ["A", "B", "C", "D"]) {
    const label = text(properties, `보기 ${letter}`);
    if (label) choices.push({ text: label, weights: parseWeights(text(properties, `가중치 ${letter}`)) });
  }
  return { text: text(properties, "문항"), choices };
}

function toResult(properties: Properties, testColor: string): Result {
  const title = text(properties, "제목");
  return {
    key: text(properties, "결과 키"),
    title,
    description: text(properties, "설명"),
    punchline: text(properties, "펀치라인"),
    shareText: text(properties, "공유 문구") || `나는 ${title} 나왔어. 너는?`,
    color: text(properties, "색") || testColor,
    emoji: text(properties, "이모지") || "✨",
  };
}

/** 세 데이터베이스를 읽어 테스트로 묶는다. 문제가 있는 테스트는 빼고 warn으로 알린다. */
export async function fetchNotionContent(
  client: NotionClient,
  ids: NotionIds,
  warn: (message: string) => void,
): Promise<NotionContent> {
  const testRows = await rows(client, ids.tests);
  const questionRows = (await rows(client, ids.questions)).sort(byOrder);
  const resultRows = (await rows(client, ids.results)).sort(byOrder);
  const content: NotionContent = { tests: [], hidden: [] };
  const seen = new Set<string>();

  for (const row of testRows) {
    const slug = text(row, "slug");
    const state = text(row, "상태");
    if (state === "숨김") {
      content.hidden.push(slug);
      continue;
    }
    if (state !== "공개") continue; // 초안은 아직 반영하지 않는다.
    if (seen.has(slug)) {
      warn(`slug "${slug}" 행이 둘 이상입니다. 첫 행만 씁니다.`);
      continue;
    }
    seen.add(slug);

    const title = text(row, "제목");
    const color = text(row, "대표색") || "#C8FF00";
    const belongs = (child: Properties) => text(child, "테스트") === slug;
    const test: Test = {
      slug,
      title,
      subtitle: text(row, "부제"),
      status: "published",
      category: text(row, "카테고리"),
      intro: text(row, "인트로 문구"),
      shareText: text(row, "공유 문구") || title,
      season: row["시즌 여부"]?.checkbox === true,
      color,
      emoji: text(row, "이모지") || "✨",
      questions: questionRows.filter(belongs).map(toQuestion),
      results: resultRows.filter(belongs).map((result) => toResult(result, color)),
    };
    const errors = validateTest(test);
    if (errors.length > 0) warn(`"${slug}"는 반영하지 않습니다: ${errors.join("; ")}`);
    else content.tests.push(test);
  }
  return content;
}

/**
 * 환경변수가 없으면 null. 읽기에 실패해도 던지지 않고 null을 돌려줘 로컬 콘텐츠로 빌드하게 한다(D6).
 */
export async function loadNotionContent(
  env: Record<string, string | undefined>,
  createClient: (token: string) => NotionClient,
  warn: (message: string) => void,
): Promise<NotionContent | null> {
  const values = [env.NOTION_TOKEN, env.NOTION_TESTS_DB_ID, env.NOTION_QUESTIONS_DB_ID, env.NOTION_RESULTS_DB_ID];
  if (values.every((value) => !value)) return null;
  const [token, tests, questions, results] = values;
  if (!token || !tests || !questions || !results) {
    warn("NOTION_ 환경변수 4개가 모두 있어야 합니다. 로컬 콘텐츠로 빌드합니다.");
    return null;
  }
  try {
    return await fetchNotionContent(createClient(token), { tests, questions, results }, warn);
  } catch (error) {
    warn(`Notion을 읽지 못해 로컬 콘텐츠로 빌드합니다: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/** 같은 slug는 제자리에서 덮어쓰고, 새 slug는 뒤에 더한다. */
export function mergeTests(local: readonly Test[], notion: NotionContent | null): Test[] {
  const merged = new Map(local.map((test) => [test.slug, test]));
  for (const test of notion?.tests ?? []) merged.set(test.slug, test);
  for (const slug of notion?.hidden ?? []) merged.delete(slug);
  return [...merged.values()].filter((test) => test.status === "published");
}
