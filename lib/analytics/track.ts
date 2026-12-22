/**
 * 브라우저에서 이벤트를 보낸다. 쿠키와 식별값을 쓰지 않는다.
 * 탭 저장소에는 어느 콘텐츠의 친구 링크로 들어왔는지만 첫 시작까지 둔다.
 */
import { parseDevice, readDevice } from "../pick/device.ts";
import { read, write } from "../play/storage.ts";
import { parseOutcome, readOutcome } from "../play/store.ts";
import { detectSource, type EventName, slugFromPath, type Source } from "./events.ts";
import { isArrival, parseSharedLink } from "./visit.ts";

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
export function track(event: Exclude<EventName, "friend_visit" | "friend_start">, slug?: string): void {
  if (typeof window === "undefined") return;
  send(event, slug ?? slugFromPath(window.location.pathname));
  if (event !== "start") return;
  const from = read("sessionStorage", FRIEND_KEY);
  if (from === null) return;
  write("sessionStorage", FRIEND_KEY, null);
  send("friend_start", from);
}

/** 이 탭에서 나온 결과이거나 이 기기에서 만든 문제와 채점표인가 */
function isMine(slug: string, mark: string): boolean {
  const { quizzes, sheets } = parseDevice(readDevice(slug));
  return parseOutcome(readOutcome(slug))?.key === mark || quizzes.includes(mark) || sheets.includes(mark);
}

/** 문서를 연 뒤 한 번 부른다. 친구 링크로 막 들어왔으면 센다. */
export function trackArrival(): void {
  const { origin, pathname, search } = window.location;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!isArrival({ navigation: entry?.type, referrer: document.referrer, origin })) return;
  const link = parseSharedLink(pathname, search);
  const friend = link && !isMine(link.slug, link.mark) ? link.slug : null;
  write("sessionStorage", FRIEND_KEY, friend);
  if (friend) send("friend_visit", friend);
}
