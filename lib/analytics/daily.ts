/**
 * 하루 접속자: 브라우저마다 한국 시간 하루에 한 번 센다.
 * 오늘 셌다는 표시는 이 브라우저에 날짜 하나로만 두고, 서버로는 날짜도 식별값도 보내지 않는다.
 * 같은 사람의 다른 기기나 시크릿 창은 따로 센다. 저장소가 막힌 브라우저는 문서를 열 때마다 센다.
 */
import { kstDate } from "../time.ts";

export const DAY_KEY = "visit:day";

/** 표시를 읽고 쓰는 곳. 브라우저에서는 lib/play/storage.ts의 localStorage다. */
export interface DayMark {
  read(): string | null;
  write(day: string): void;
}

/** 오늘(KST) 처음이면 오늘 날짜를 적고 true. 이미 적혀 있으면 false */
export function firstToday(mark: DayMark, now = new Date()): boolean {
  const today = kstDate(now);
  if (mark.read() === today) return false;
  mark.write(today);
  return true;
}
