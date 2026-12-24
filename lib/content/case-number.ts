/** 사건 번호. 공개 순서(content/schedule.ts)에서 나온다. 콘텐츠 파일에 따로 적지 않는다. */
import { SCHEDULE } from "../../content/schedule.ts";
import type { Schedule } from "./publish.ts";

/** 첫 묶음부터 센 순번(1부터). 쉬는 주는 세지 않는다. 순서에 적히지 않은 편은 undefined */
export function caseNumber(slug: string, schedule: Schedule = SCHEDULE): number | undefined {
  const order = [...schedule.first, ...schedule.weekly.filter((entry) => entry !== null), ...Object.keys(schedule.fixed)];
  const at = [...new Set(order)].indexOf(slug);
  return at < 0 ? undefined : at + 1;
}

/** "No.006". 번호가 없으면 undefined */
export function caseLabel(slug: string, schedule: Schedule = SCHEDULE): string | undefined {
  const number = caseNumber(slug, schedule);
  return number === undefined ? undefined : `No.${String(number).padStart(3, "0")}`;
}
