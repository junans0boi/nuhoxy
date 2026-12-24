/**
 * 공개 순서와 홈 맨 위 고정. 편을 언제 여는지는 이 파일 하나에서 정한다.
 *
 * 고치는 법
 * - 첫 공개일을 옮긴다: FIRST_DAY만 고친다. 첫 묶음과 주 1편의 날짜가 모두 따라 움직인다.
 * - 한 주 쉰다: WEEKLY에서 쉴 자리에 null을 넣는다. 그 뒤의 편이 한 주씩 밀린다.
 * - 새 편을 넣는다: WEEKLY에서 열 주의 자리에 slug를 적는다. null 자리를 바꾸거나 끝에 더한다.
 * - 이미 연 편을 홈에서 잠갔다가 묶어서 다시 연다: LOCKED에 여는 날과 편을 적는다. 받은 링크와 검색은 잠근 동안에도 열린다.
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
 * 2026-12-23부터는 날짜를 두지 않는다: 승인(review)된 편은 다음 배포에서 바로 열린다.
 * 여기 적힌 편은 첫 공개일 0시로 치고, 적히지 않은 편은 "바로 공개"다. 같은 때 열린 편끼리는 적은 순서대로 놓인다
 * (lib/home/board.ts의 homeOrder). 사건 번호(No.001…)도 이 순서에서 나오므로 이미 열린 편의 자리는 바꾸지 않는다.
 */
const FIRST_BATCH = [
  "fortune-2027",
  "meme-2026",
  "read-ignore",
  "pick-me",
  "groupchat",
  "noonchi",
  "homebody",
  "kid-2000s",
  "godlife",
  "order-for-me",
  "bought-or-not",
  "procrastinate",
  "first-day",
  "exam-week",
  "dopamine",
];

/**
 * 주 1편 순서. 첫 줄이 첫 공개일 + 7일, 다음 줄이 + 14일 … 매번 18시. null은 쉬는 주.
 * 승인(review)이 없으면 날짜가 와도 열리지 않는다. 매운맛은 spicyReview가 따로 있어야 보인다.
 */
const WEEKLY: (string | null)[] = [
  null, // 2026-12-30, LOCKED의 첫 묶음
  null, // 2027-01-06, LOCKED의 둘째 묶음
  "crime-record", // 2027-01-13
  "phone-age", // 2027-01-20
  "crush-tell", // 2027-01-27
  "ex-files", // 2027-02-03
];

/**
 * 홈에서 잠근 편. 처음 온 사람이 고르기 쉽게 다섯 편만 두고 나머지를 매주 수요일 18시에 다섯 편씩 다시 연다.
 * 잠근 동안 홈 목록과 알림판, "이 사건도 조사해 봐"에서 빠지고 "곧 열리는 사건"에 나온다. 주소는 그대로 열려 있어
 * 이미 나눈 링크와 보관함이 깨지지 않는다. 한 묶음은 적은 순서대로 놓이고 첫 줄이 그 주의 대표다. 여는 날은 옮겨도 된다.
 * 사건 번호는 FIRST_BATCH의 순서에서 나오므로 잠가도 바뀌지 않는다.
 */
const LOCKED = [
  { opens: "2026-12-30", slugs: ["godlife", "dopamine", "groupchat", "homebody", "order-for-me"] },
  { opens: "2027-01-06", slugs: ["kid-2000s", "bought-or-not", "procrastinate", "first-day", "exam-week"] },
];

/** 날짜를 못 박은 편(시간대까지 적는다). 지금은 쓰지 않는다. */
const FIXED: Record<string, string> = {};

/** 홈 맨 위 칸에 고정하는 기간. from의 0시부터 to의 자정까지다. 그사이 새 편이 열려도 맨 위는 바뀌지 않는다. */
const PINS = [
  { slug: "fortune-2027", from: FIRST_DAY, to: "2027-01-10" },
  { slug: "fortune-2027", from: "2027-02-05", to: "2027-02-09" }, // 설 연휴
];

export const SCHEDULE: Schedule = { firstDay: FIRST_DAY, first: FIRST_BATCH, weekly: WEEKLY, locked: LOCKED, fixed: FIXED, pins: PINS };
