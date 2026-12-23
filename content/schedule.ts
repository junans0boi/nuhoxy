/**
 * 공개 순서와 홈 맨 위 고정. 편을 언제 여는지는 이 파일 하나에서 정한다.
 *
 * 고치는 법
 * - 첫 공개일을 옮긴다: FIRST_DAY만 고친다. 첫 묶음과 주 1편의 날짜가 모두 따라 움직인다.
 * - 한 주 쉰다: WEEKLY에서 쉴 자리에 null을 넣는다. 그 뒤의 편이 한 주씩 밀린다.
 * - 새 편을 넣는다: WEEKLY에서 열 주의 자리에 slug를 적는다. null 자리를 바꾸거나 끝에 더한다.
 * - 날짜를 못 박는다: FIXED에 적는다. FIRST_DAY를 옮겨도 움직이지 않는다. PINS의 날짜도 움직이지 않는다.
 *
 * 한 편의 공개 시각은 위에서부터 먼저 맞는 것으로 정해진다.
 * 1. 콘텐츠 파일의 publishAt
 * 2. FIXED
 * 3. FIRST_BATCH(첫 공개일 0시)와 WEEKLY(7일마다 18시)
 * 4. 어디에도 없으면 바로 공개
 *
 * 시각은 모두 한국 시간이다. 빌드한 시각으로 판정하므로 그 시각이 지난 뒤 다시 빌드해야 바뀐다.
 * 예약 작업은 매일 18:05에 돈다. 0시로 적은 날짜(FIXED의 0시, 첫 묶음, PINS의 시작과 끝)는 그날 18:05에 반영되고,
 * 더 일찍 바꾸려면 그 시각 뒤에 직접 배포한다(deploy/DEPLOY.md).
 * 고친 뒤 `npm run content:check`가 없는 slug, 두 번 적은 slug, 틀린 날짜를 잡는다.
 */
import type { Schedule } from "../lib/content/publish.ts";

/** 첫 공개일(YYYY-MM-DD) */
export const FIRST_DAY = "2026-12-23";

/**
 * 첫 공개일 0시에 함께 여는 편. 같은 때 열린 편끼리는 적은 순서대로 놓되, 맞닿은 칸이 같은 색이면
 * 뒤의 편이 맞닿지 않는 자리로 밀린다(lib/home/board.ts의 homeBoard). 맨 위 고정과 가장 최근 편의 자리는 움직이지 않는다.
 * 예: 첫 공개일에는 meme-2026과 read-ignore가 같은 노랑이라 read-ignore가 5번째에 놓인다. 실제 순서는 tests/schedule.test.ts에 있다.
 */
const FIRST_BATCH = ["fortune-2027", "meme-2026", "read-ignore", "pick-me", "groupchat", "noonchi", "homebody"];

/** 그 뒤 주 1편. 첫 줄이 첫 공개일 + 7일, 다음 줄이 + 14일 … 매번 18시에 연다. null은 쉬는 주 */
const WEEKLY = [
  "kid-2000s",
  "order-for-me",
  "procrastinate",
  null, // 새 편 자리
  "dopamine",
  null,
  null,
  null, // 이 주에는 first-day가 열린다(콘텐츠 파일의 publishAt)
  "bought-or-not",
];

/** 날짜를 못 박은 편(시간대까지 적는다). 콘텐츠 파일에 publishAt이 있는 편(first-day, exam-week)은 적지 않아도 된다. */
const FIXED = {
  godlife: "2026-12-31T18:00:00+09:00", // 새해 첫날에 맞춰 전날 저녁 예약 작업에서 연다
};

/** 홈 맨 위 칸에 고정하는 기간. from의 0시부터 to의 자정까지다. 그사이 새 편이 열려도 맨 위는 바뀌지 않는다. */
const PINS = [
  { slug: "fortune-2027", from: FIRST_DAY, to: "2027-01-10" },
  { slug: "fortune-2027", from: "2027-02-05", to: "2027-02-09" }, // 설 연휴
];

export const SCHEDULE: Schedule = { firstDay: FIRST_DAY, first: FIRST_BATCH, weekly: WEEKLY, fixed: FIXED, pins: PINS };
