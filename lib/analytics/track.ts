/**
 * 브라우저에서 이벤트를 보낸다. 쿠키와 식별값을 쓰지 않는다.
 * 탭 저장소에는 어느 콘텐츠의 친구 링크로 들어왔는지만 첫 시작까지 두고,
 * 브라우저 저장소에는 하루 접속자로 센 날짜와 처음 온 날짜만 둔다.
 */
import { readDevice } from "../pick/device.ts";
import { readSaved } from "../play/saved.ts";
import { canKeep, read, write } from "../play/storage.ts";
import { readOutcome } from "../play/store.ts";
import { countVisit, DAY_KEY, FIRST_KEY } from "./daily.ts";
import { detectSource, type EventName, slugFromPath, type Source } from "./events.ts";
import { isArrival, isOwn, parseSharedLink } from "./visit.ts";

const FRIEND_KEY = "visit:friend";

let source: Source | undefined;
/** 매운맛을 고른 채 보고 있는 결과 화면의 콘텐츠. 그 콘텐츠의 저장과 공유는 spicy_save, spicy_share로도 센다. */
let spicySlug: string | null = null;

/** 결과 화면이 맵기를 바꿀 때 부른다. 화면을 떠나면 null */
export function markSpicy(slug: string | null): void {
  spicySlug = slug;
}

/** 보낸다. 돌려받는 약속은 응답이 오거나 실패하면 끝나고, 실패해도 거부되지 않는다. */
function send(event: EventName, slug: string): Promise<void> {
  // 첫 호출 때의 유입 경로를 방문 내내 쓴다.
  source ??= detectSource(document.referrer, navigator.userAgent, window.location.host);
  return fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, slug, source }),
    keepalive: true,
    referrerPolicy: "no-referrer",
  }).then(
    () => {},
    () => {},
  );
}

/**
 * 예) track("complete", "dopamine"). slug를 비우면 현재 주소에서 정한다.
 * pageview는 레이아웃이 자동으로 보내므로 직접 부르지 않는다. 실패는 조용히 무시한다.
 */
export function track(
  event: Exclude<EventName, "daily_visit" | "return_visit" | "friend_visit" | "friend_start" | "spicy_save" | "spicy_share">,
  slug?: string,
): void {
  if (typeof window === "undefined") return;
  const name = slug ?? slugFromPath(window.location.pathname);
  send(event, name);
  if ((event === "save" || event === "share") && name === spicySlug) send(event === "save" ? "spicy_save" : "spicy_share", name);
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

const markOf = (key: string) => ({
  read: () => read("localStorage", key),
  write: (day: string) => write("localStorage", key, day),
});
const dayMark = markOf(DAY_KEY);
const firstMark = markOf(FIRST_KEY);

let firstChecked: () => void;
/** 문서를 연 뒤 첫 trackDailyVisit이 끝나면(셀 것을 서버가 받았거나 셀 것이 없으면) 풀린다. */
const firstCheck = new Promise<void>((done) => (firstChecked = done));

/**
 * 화면을 열 때마다 부른다. 한국 시간으로 날짜가 바뀐 뒤 처음이면 지금 화면으로 한 번 센다.
 * 처음 온 날이 아닌 날이면 다시 온 방문도 한 번 센다. 창을 닫으면 사라지는 저장소에서는 세지 않는다.
 */
export function trackDailyVisit(now = new Date()): void {
  const { daily, returning } = countVisit(dayMark, canKeep() ? firstMark : null, now);
  if (!daily) return firstChecked();
  const slug = slugFromPath(window.location.pathname);
  send("daily_visit", slug).then(firstChecked);
  if (returning) send("return_visit", slug);
}

/**
 * 이 문서의 하루 접속자 셈이 서버에 닿은 뒤 풀린다. 접속자 수가 내 방문까지 담게 이것을 기다린 뒤 묻는다.
 * 화면의 효과(effect)가 레이아웃의 측정보다 먼저 돌아도 기다릴 수 있게, 셈을 시작하기 전에 불러도 된다.
 */
export const dailyVisitCounted = (): Promise<void> => firstCheck;
