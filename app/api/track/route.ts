import { parseHit } from "@/lib/analytics/events";
import { getDb } from "@/lib/server/db";
import { ApiError, apiHandler, readJsonObject } from "@/lib/server/http";
import { recordHit } from "@/lib/server/metrics";
import { enforceIpLimit } from "@/lib/server/rate-limit";

/** 통신사 공유 IP를 고려한 넉넉한 상한. 집계 부풀리기만 막는다. */
const DAILY_LIMIT_PER_IP = 3000;

export const POST = apiHandler(async (request) => {
  const hit = parseHit(await readJsonObject(request, 256));
  if (!hit) throw new ApiError(400, "invalid_event", "요청 형식이 올바르지 않아요.");
  const db = getDb();
  enforceIpLimit(request, "track", DAILY_LIMIT_PER_IP, { db });
  recordHit(db, hit);
  return new Response(null, { status: 204 });
});
