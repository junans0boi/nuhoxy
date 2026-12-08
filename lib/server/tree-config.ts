/**
 * 트리의 공개·삭제 시각 (D15~D17). 판정은 서버 시각만 쓴다.
 * 환경변수는 검증용이며 운영에서는 비워 둔다(약관·개인정보처리방침의 날짜와 같아야 한다).
 */
const DEFAULT_REVEAL_AT = "2026-12-25T00:00:00+09:00";
const DEFAULT_DELETE_AT = "2027-01-31T00:00:00+09:00";

// 시간대가 없으면 서버 설정에 따라 시각이 달라지므로 받지 않는다.
const ISO_WITH_ZONE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;

export interface TreeTimes {
  revealAt: Date;
  deleteAt: Date;
}

function read(env: Record<string, string | undefined>, name: string, fallback: string): Date {
  const value = env[name] || fallback;
  const date = new Date(value);
  if (!ISO_WITH_ZONE.test(value) || Number.isNaN(date.getTime())) {
    throw new Error(`${name} must be an ISO 8601 time with a time zone`);
  }
  return date;
}

/** 설정이 잘못되면 예외를 던진다(편지가 일찍 열리지 않도록 요청을 실패시킨다). */
export function treeTimes(env: Record<string, string | undefined> = process.env): TreeTimes {
  const revealAt = read(env, "TREE_REVEAL_AT", DEFAULT_REVEAL_AT);
  const deleteAt = read(env, "TREE_DELETE_AT", DEFAULT_DELETE_AT);
  if (deleteAt <= revealAt) throw new Error("TREE_DELETE_AT must be after TREE_REVEAL_AT");
  return { revealAt, deleteAt };
}
