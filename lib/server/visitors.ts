/** GET /api/visitors의 응답. 라우트 밖에 두어 테스트에서 부른다. */
import type { Db } from "./db.ts";
import { visitorTotals } from "./metrics.ts";

/** 브라우저가 이 동안 다시 묻지 않는다. 숫자가 1분 늦어도 괜찮은 자리다. */
export const VISITORS_CACHE = "public, max-age=60";

/** 측정 파일이 아직 없으면(db가 null) 0, 0 */
export function visitorsResponse(db: Db | null, now = new Date()): Response {
  const totals = db ? visitorTotals(db, now) : { today: 0, total: 0 };
  return Response.json(totals, { headers: { "Cache-Control": VISITORS_CACHE } });
}
