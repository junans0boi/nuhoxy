/**
 * 브라우저에서 이벤트를 보낸다. 쿠키와 식별값을 쓰지 않는다.
 * 탭 저장소에는 어느 콘텐츠의 친구 링크로 들어왔는지만 첫 시작까지 두고,
 * 브라우저 저장소에는 하루 접속자로 센 날짜 하나만 둔다.
 */
import { readDevice } from "../pick/device.ts";
import { readSaved } from "../play/saved.ts";
import { read, write } from "../play/storage.ts";
import { readOutcome } from "../play/store.ts";
import { DAY_KEY, firstToday } from "./daily.ts";
import { detectSource, type EventName, slugFromPath, type Source } from "./events.ts";
import { isArrival, isOwn, parseSharedLink } from "./visit.ts";

const FRIEND_KEY = "visit:friend";

let source: Source | undefined;

function send(event: EventName, slug: string): void {
  // 첫 호출 때의 유입 경로를 방문 내내 쓴다.
  source ??= detectSource(document.referrer, navigator.userAgent, window.location.host);
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, slug, source }),
    keepalive: true,
    referrerPolicy: "no-referrer",
  }).catch(() => {});
}

/**
 * 예) track("complete", "dopamine"). slug를 비우면 현재 주소에서 정한다.
 * pageview는 레이아웃이 자동으로 보내므로 직접 부르지 않는다. 실패는 조용히 무시한다.
 */
export function track(event: Exclude<EventName, "daily_visit" | "friend_visit" | "friend_start">, slug?: string): void {
  if (typeof window === "undefined") return;
  send(event, slug ?? slugFromPath(window.location.pathname));
  if (event !== "start") return;
  const from = read("sessionStorage", FRIEND_KEY);
  if (from === null) return;
  write("sessionStorage", FRIEND_KEY, null);
  send("friend_start", from);
}

/** 문서를 연 뒤 한 번 부른다. 친구 링크로 막 들어왔으면 센다. */
export function trackArrival(): void {
  const { origin, pathname, search } = window.location;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!isArrival({ navigation: entry?.type, referrer: document.referrer, origin })) return;
  const link = parseSharedLink(pathname, search);
  const own = link && isOwn(link, { outcome: readOutcome(link.slug), saved: readSaved(), device: readDevice(link.slug) });
  const friend = link && !own ? link.slug : null;
  write("sessionStorage", FRIEND_KEY, friend);
  if (friend) send("friend_visit", friend);
}

const dayMark = {
  read: () => read("localStorage", DAY_KEY),
  write: (day: string) => write("localStorage", DAY_KEY, day),
};

/** 화면을 열 때마다 부른다. 한국 시간으로 날짜가 바뀐 뒤 처음이면 지금 화면으로 한 번 센다. */
export function trackDailyVisit(now = new Date()): void {
  if (firstToday(dayMark, now)) send("daily_visit", slugFromPath(window.location.pathname));
}
