/**
 * 하루 접속자: 브라우저마다 한국 시간 하루에 한 번 센다.
 * 오늘 셌다는 표시는 이 브라우저에 날짜 하나로만 두고, 서버로는 날짜도 식별값도 보내지 않는다.
 * 같은 사람의 다른 기기나 시크릿 창은 따로 센다. 저장소가 막힌 브라우저는 문서를 열 때마다 센다.
 *
 * 다시 온 방문: 이 브라우저에 처음 온 날(KST)을 하나 더 적어 두고, 그날이 아닌 날의 첫 방문을 한 번 더 센다.
 * 처음 온 날도 서버로 보내지 않는다. 저장소가 막힌 브라우저에서는 세지 않는다.
 */
import { kstDate } from "../time.ts";

export const DAY_KEY = "visit:day";
export const FIRST_KEY = "visit:first";

/** 표시를 읽고 쓰는 곳. 브라우저에서는 lib/play/storage.ts의 localStorage다. */
export interface DayMark {
  read(): string | null;
  write(day: string): void;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const validDay = (value: string | null): string | null => (value !== null && DAY.test(value) ? value : null);

/** 오늘(KST) 처음이면 오늘 날짜를 적고 true. 이미 적혀 있으면 false */
export function firstToday(mark: DayMark, now = new Date()): boolean {
  return countVisit(mark, null, now).daily;
}

export interface VisitCount {
  /** 오늘 첫 방문이라 daily_visit을 센다 */
  daily: boolean;
  /** 오늘 첫 방문이고, 처음 온 날보다 뒤라 return_visit도 센다 */
  returning: boolean;
}

/**
 * 오늘 셀 것을 정하고 표시를 고친다. first는 창을 닫아도 남는 저장소일 때만 넘긴다(아니면 null).
 * 처음 온 날이 비어 있으면 오늘로 적는다. 다만 하루 접속 표시에 오늘이 아닌 날이 남아 있으면
 * 그날 이미 왔던 브라우저이므로, 그날을 처음 온 날로 적고 오늘을 다시 온 방문으로 센다.
 */
export function countVisit(day: DayMark, first: DayMark | null, now = new Date()): VisitCount {
  const today = kstDate(now);
  const before = day.read();
  if (before === today) return { daily: false, returning: false };
  day.write(today);
  if (first === null) return { daily: true, returning: false };

  const stored = validDay(first.read());
  const earlier = validDay(before);
  const since = stored ?? (earlier !== null && earlier < today ? earlier : today);
  if (since !== stored) first.write(since);
  return { daily: true, returning: since < today };
}
