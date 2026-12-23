import { getItem } from "@/lib/content/registry";
import { getDb } from "@/lib/server/db";
import { feedbackHandler } from "@/lib/server/feedback";
import { windowIpLimit } from "@/lib/server/rate-limit";

/** 같은 IP(학교, 통신사 공유 IP 포함)에서 10분에 5개까지. 글 도배로 파일이 커지는 것만 막는다. */
const checkLimit = windowIpLimit(5, 10 * 60 * 1000);

/** 의견 보내기. 종류, 테스트(있으면), 글, 시각만 저장한다. IP와 브라우저 정보는 저장하지 않는다. */
export const POST = feedbackHandler({
  db: getDb,
  limit: checkLimit,
  known: (slug) => getItem(slug) !== undefined,
});
