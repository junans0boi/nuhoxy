/** 홈의 접속자 수 한 줄. 서버(app/api/visitors)와 브라우저(components/VisitorCount)가 함께 쓴다. */

export interface Visitors {
  /** 오늘(KST) 하루 접속자 합 */
  today: number;
  /** 모든 날의 하루 접속자 합 */
  total: number;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** /api/visitors 응답을 검사한다. 모양이 틀리면 null */
export function parseVisitors(body: unknown): Visitors | null {
  if (typeof body !== "object" || body === null) return null;
  const { today, total } = body as Record<string, unknown>;
  return isCount(today) && isCount(total) && today <= total ? { today, total } : null;
}

const NUMBER = new Intl.NumberFormat("ko-KR");

/** 천 단위 쉼표. 예) 12345 → "12,345" */
export const formatCount = (n: number): string => NUMBER.format(n);

/** 가운뎃점 앞뒤 두 토막. 예) ["오늘 3명", "누적 1,204명"] */
export function visitorParts({ today, total }: Visitors): [string, string] {
  return [`오늘 ${formatCount(today)}명`, `누적 ${formatCount(total)}명`];
}

/** 예) "오늘 3명 · 누적 1,204명" */
export const visitorLine = (visitors: Visitors): string => visitorParts(visitors).join(" · ");
