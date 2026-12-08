/** 모든 "하루"는 한국 시간(UTC+9, 서머타임 없음) 기준이다. */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 주어진 시각의 KST 날짜 "YYYY-MM-DD" */
export function kstDate(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}
