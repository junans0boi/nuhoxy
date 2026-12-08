/** KST 하루 단위 요청 제한 (D18, D23). */
import { kstDate } from "../time.ts";
import { type Db, ensureSchema, getDb } from "./db.ts";
import { ApiError } from "./http.ts";
import { clientIpHash } from "./identity.ts";

const DDL = `
  CREATE TABLE IF NOT EXISTS rate_limits (
    day TEXT NOT NULL,
    scope TEXT NOT NULL,
    key TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (day, scope, key)
  ) WITHOUT ROWID;
`;

export interface DailyLimit {
  /** 기능 이름. 예: "tree:create" */
  scope: string;
  /** 제한 대상. 보통 IP 해시 (원문 IP를 넣지 않는다) */
  key: string;
  limit: number;
  now?: Date;
}

/** 오늘 몫을 하나 쓴다. 남은 몫이 없으면 false. 지난 날짜의 기록은 지운다. */
export function consumeDaily(db: Db, { scope, key, limit, now }: DailyLimit): boolean {
  if (limit <= 0) return false;
  ensureSchema(db, "rate-limit", DDL);
  const day = kstDate(now);
  db.prepare("DELETE FROM rate_limits WHERE day < ?").run(day);
  const row = db
    .prepare(
      `INSERT INTO rate_limits (day, scope, key, count) VALUES (?, ?, ?, 1)
       ON CONFLICT (day, scope, key) DO UPDATE SET count = count + 1 WHERE count < ?
       RETURNING count`,
    )
    .get(day, scope, key, limit);
  return row !== undefined;
}

/**
 * 요청 IP의 오늘 몫을 쓰고, 넘으면 429를 던진다.
 * 입력 검증 뒤에 부르고, 저장과 함께 transaction() 안에서 부르면 저장 실패 때 몫이 돌아온다.
 */
export function enforceIpLimit(
  request: Request,
  scope: string,
  limit: number,
  { db = getDb(), now }: { db?: Db; now?: Date } = {},
): void {
  if (!consumeDaily(db, { scope, key: clientIpHash(request), limit, now })) {
    throw new ApiError(429, "rate_limited", "오늘 가능한 횟수를 모두 썼어요. 내일 다시 시도해 주세요.");
  }
}
