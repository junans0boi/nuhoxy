/**
 * 밸런스게임 투표 저장(D23). 서버 전용.
 * 저장하는 것은 브라우저 토큰의 해시와 문항별 선택, 보기별 합계뿐이다. IP와 시각은 표에 남기지 않는다.
 */
import { MINORITY_QUESTIONS } from "../../content/minority.ts";
import { type Db, ensureSchema, transaction } from "../server/db.ts";
import { ApiError, json, readJsonObject } from "../server/http.ts";
import { sha256 } from "../server/identity.ts";
import { enforceIpLimit } from "../server/rate-limit.ts";
import { buildReport, type Choices, type Counts } from "./report.ts";

/** 통신사 공유 IP를 고려한 값. 한 번의 요청에 10문항이 함께 온다. */
export const DAILY_VOTE_REQUESTS_PER_IP = 200;

const TOKEN = /^[0-9a-f]{32}$/;

const DDL = `
  CREATE TABLE IF NOT EXISTS minority_votes (
    token_hash TEXT NOT NULL,
    question TEXT NOT NULL,
    choice INTEGER NOT NULL CHECK (choice IN (0, 1)),
    PRIMARY KEY (token_hash, question)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS minority_counts (
    question TEXT NOT NULL,
    choice INTEGER NOT NULL CHECK (choice IN (0, 1)),
    count INTEGER NOT NULL,
    PRIMARY KEY (question, choice)
  ) WITHOUT ROWID;
`;

/** 토큰과 모든 문항의 선택이 있어야 한다. 형식이 틀리면 null */
function parseBallot({ token, answers }: Record<string, unknown>): { token: string; choices: Choices } | null {
  if (typeof token !== "string" || !TOKEN.test(token)) return null;
  if (typeof answers !== "object" || answers === null) return null;
  if (Object.keys(answers).length !== MINORITY_QUESTIONS.length) return null;
  const choices: Choices = {};
  for (const { id } of MINORITY_QUESTIONS) {
    const choice = (answers as Record<string, unknown>)[id];
    if (choice !== 0 && choice !== 1) return null;
    choices[id] = choice;
  }
  return { token, choices };
}

/**
 * 이 토큰이 처음 답한 문항만 더한다. transaction() 안에서 부른다.
 * counted: 이번에 더한 문항 수, changed: 이미 투표한 문항 중 이번 답이 처음 답과 다른 문항 수
 */
function record(db: Db, tokenHash: string, choices: Choices): { counted: number; changed: number } {
  const vote = db.prepare(
    "INSERT INTO minority_votes (token_hash, question, choice) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
  );
  const stored = db.prepare("SELECT choice FROM minority_votes WHERE token_hash = ? AND question = ?");
  const count = db.prepare(
    `INSERT INTO minority_counts (question, choice, count) VALUES (?, ?, 1)
     ON CONFLICT (question, choice) DO UPDATE SET count = count + 1`,
  );
  let counted = 0;
  let changed = 0;
  for (const [question, choice] of Object.entries(choices)) {
    if (vote.run(tokenHash, question, choice).changes === 0) {
      if (Number(stored.get(tokenHash, question)?.choice) !== choice) changed++;
      continue;
    }
    count.run(question, choice);
    counted++;
  }
  return { counted, changed };
}

function readCounts(db: Db): Counts {
  const counts = new Map<string, [number, number]>();
  for (const row of db.prepare("SELECT question, choice, count FROM minority_counts").all()) {
    const id = String(row.question);
    const pair = counts.get(id) ?? [0, 0];
    pair[Number(row.choice)] = Number(row.count);
    counts.set(id, pair);
  }
  return counts;
}

/** POST /api/minority: 투표하고 지금의 집계로 계산한 결과를 돌려준다. 다시 보내도 표는 늘지 않는다. */
export async function handleVote(request: Request, db: Db, now?: Date): Promise<Response> {
  const ballot = parseBallot(await readJsonObject(request, 1024));
  if (!ballot) throw new ApiError(400, "invalid_ballot", "답이 올바르지 않아요. 처음부터 다시 해 주세요.");

  ensureSchema(db, "minority", DDL);
  const result = transaction(db, () => {
    enforceIpLimit(request, "minority:vote", DAILY_VOTE_REQUESTS_PER_IP, { db, now });
    return { ...record(db, sha256(ballot.token), ballot.choices), ...buildReport(ballot.choices, readCounts(db)) };
  });
  return json(result);
}
