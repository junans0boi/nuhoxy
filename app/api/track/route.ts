import { parseHit } from "@/lib/analytics/events";
import { getDb } from "@/lib/server/db";
import { ApiError, apiHandler, readJsonObject } from "@/lib/server/http";
import { recordHit } from "@/lib/server/metrics";
import { dailyIpLimit } from "@/lib/server/rate-limit";

/** 통신사와 학교의 공유 IP를 고려한 넉넉한 상한. 집계 부풀리기만 막는다. */
const checkLimit = dailyIpLimit(3000);

export const POST = apiHandler(async (request) => {
  const hit = parseHit(await readJsonObject(request, 256));
  if (!hit) throw new ApiError(400, "invalid_event", "요청 형식이 올바르지 않아요.");
  checkLimit(request);
  recordHit(getDb(), hit);
  return new Response(null, { status: 204 });
});
