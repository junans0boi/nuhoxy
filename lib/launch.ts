/**
 * 콘텐츠 오픈 일정(기획서 통합 일정). 키는 테스트 slug와 "fortune", "minority".
 * 여기에 없는 콘텐츠(트리, Notion에서 새로 추가한 테스트)는 바로 열린다.
 *
 * 페이지는 빌드 때 정적으로 만들어지므로 **빌드한 시각**으로 판정한다.
 * 오픈일 0시(KST)가 지난 뒤 다시 빌드하고 재시작해야 열린다(deploy/DEPLOY.md).
 */
export const LAUNCH_SCHEDULE: Readonly<Record<string, string>> = {
  fortune: "2027-01-09T00:00:00+09:00",
  dopamine: "2027-01-09T00:00:00+09:00",
  psycho: "2027-01-16T00:00:00+09:00",
  quit: "2027-01-16T00:00:00+09:00",
  love: "2027-01-16T00:00:00+09:00",
  meme: "2027-02-06T00:00:00+09:00",
  minority: "2027-02-06T00:00:00+09:00",
};

// 시간대가 없으면 서버 설정에 따라 시각이 달라지므로 받지 않는다(tree-config와 같은 규칙).
const ISO_WITH_ZONE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;

/**
 * 공개 판정에 쓰는 현재 시각. `LAUNCH_PREVIEW_AT`은 검증용이며 운영에서는 비워 둔다.
 * 값이 잘못되면 예외를 던진다(빌드를 실패시켜 콘텐츠가 잘못 열리지 않게 한다).
 */
export function launchClock(env: Record<string, string | undefined> = process.env, now: number = Date.now()): number {
  const value = env.LAUNCH_PREVIEW_AT;
  if (!value) return now;
  const time = Date.parse(value);
  if (!ISO_WITH_ZONE.test(value) || Number.isNaN(time)) {
    throw new Error("LAUNCH_PREVIEW_AT must be an ISO 8601 time with a time zone");
  }
  return time;
}

export function isLaunched(key: string, now: number = launchClock()): boolean {
  const at = LAUNCH_SCHEDULE[key];
  return at === undefined || Date.parse(at) <= now;
}
