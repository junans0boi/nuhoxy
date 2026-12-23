import { existingDb } from "@/lib/server/db";
import { apiHandler } from "@/lib/server/http";
import { visitorsResponse } from "@/lib/server/visitors";

// 빌드 때 만든 숫자가 굳지 않게 요청마다 DB를 읽는다.
export const dynamic = "force-dynamic";

/**
 * 홈의 "오늘 N명 · 누적 M명". 합계만 내려보낸다. 측정 파일이 없으면 만들지 않고 0을 보낸다.
 * 요청 제한은 두지 않는다. 쓰지 않고 작은 표를 한 번 더해 읽을 뿐이라 부풀릴 것이 없고,
 * 브라우저가 1분 동안 다시 묻지 않는다. 오류 응답은 apiHandler가 no-store로 보낸다.
 */
export const GET = apiHandler(() => visitorsResponse(existingDb()));
