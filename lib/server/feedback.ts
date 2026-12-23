/** 의견 보내기의 검사, 저장, 읽기. 라우트 밖에 두어 테스트에서 임시 DB로 부른다. */
import { SLUG } from "../analytics/events.ts";
import { cleanFeedback, type FeedbackKind, feedbackTextProblem, HONEYPOT, isFeedbackKind } from "../feedback.ts";
import type { Db } from "./db.ts";
import { ApiError, apiHandler, json, readJsonObject } from "./http.ts";

export interface Feedback {
  kind: FeedbackKind;
  /** 테스트에서 왔을 때 그 slug. 아니면 null */
  slug: string | null;
  body: string;
}

export interface FeedbackRow extends Feedback {
  id: number;
  /** 한국 시간 "YYYY-MM-DD HH:MM:SS" */
  createdAt: string;
}

/** 500자 한글(3바이트)과 이모지(4바이트), JSON의 이스케이프를 넉넉히 담는다. Caddy는 16KB까지 넘긴다. */
export const FEEDBACK_BODY_LIMIT = 4096;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 주어진 시각의 한국 시간 "YYYY-MM-DD HH:MM:SS" */
export const kstDateTime = (now: Date = new Date()): string =>
  new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");

const bad = (message: string) => new ApiError(400, "invalid_feedback", message);

/** 칸을 모두 채우는 프로그램만 채우는 빈칸이 채워졌는가 */
export const isBot = (body: Record<string, unknown>): boolean =>
  body[HONEYPOT] !== undefined && body[HONEYPOT] !== null && body[HONEYPOT] !== "";

/** 본문 검사. 틀리면 화면에 보여 줄 한국어와 함께 400을 던진다. known은 지금 보여 주는 테스트의 slug인지 */
export function parseFeedback(body: Record<string, unknown>, known: (slug: string) => boolean): Feedback {
  if (!isFeedbackKind(body.kind)) throw bad("어떤 의견인지 골라 주세요.");
  if (typeof body.body !== "string") throw bad("내용을 적어 주세요.");
  const text = cleanFeedback(body.body);
  const problem = feedbackTextProblem(text);
  if (problem) throw bad(problem);

  const slug = body.slug ?? "";
  if (typeof slug !== "string") throw bad("어느 테스트인지 알 수 없어요.");
  if (slug !== "" && !(SLUG.test(slug) && known(slug))) {
    throw bad("없는 테스트예요. 테스트 이름을 지우고 보내 주세요.");
  }
  return { kind: body.kind, slug: slug || null, body: text };
}

export function recordFeedback(db: Db, { kind, slug, body }: Feedback, now = new Date()): void {
  db.prepare("INSERT INTO feedback (created_at, kind, slug, body) VALUES (?, ?, ?, ?)").run(kstDateTime(now), kind, slug, body);
}

/** since(YYYY-MM-DD, 한국 날짜)부터의 의견. 최근 것부터 limit개와 그 기간 전체의 종류별 개수 */
export function readFeedback(db: Db, { since = "", limit = 50 }: { since?: string; limit?: number } = {}) {
  const rows = db
    .prepare("SELECT id, created_at, kind, slug, body FROM feedback WHERE created_at >= ? ORDER BY created_at DESC, id DESC LIMIT ?")
    .all(since, limit)
    .map(
      (row): FeedbackRow => ({
        id: Number(row.id),
        createdAt: String(row.created_at),
        kind: row.kind as FeedbackKind,
        slug: row.slug === null ? null : String(row.slug),
        body: String(row.body),
      }),
    );
  const counts = Object.fromEntries(
    db
      .prepare("SELECT kind, COUNT(*) AS n FROM feedback WHERE created_at >= ? GROUP BY kind")
      .all(since)
      .map((row) => [String(row.kind), Number(row.n)]),
  );
  return { rows, counts: counts as Record<string, number> };
}

/**
 * POST /api/feedback. 순서: 본문 읽기 → 빈칸이 채워졌으면 저장하지 않고 성공처럼 답하기 → 검사(400) → 요청 제한(429) → 저장.
 * 요청 본문은 오류 기록에도 남기지 않는다(apiHandler).
 */
export function feedbackHandler({
  db,
  limit,
  known,
}: {
  db: () => Db;
  limit: (request: Request) => void;
  known: (slug: string) => boolean;
}) {
  return apiHandler(async (request) => {
    const body = await readJsonObject(request, FEEDBACK_BODY_LIMIT);
    if (isBot(body)) return json({ ok: true });
    const feedback = parseFeedback(body, known);
    limit(request);
    recordFeedback(db(), feedback);
    return json({ ok: true });
  });
}
