/** 브라우저에서 이벤트를 보낸다. 쿠키·저장소·식별값을 쓰지 않는다. */
import { detectSource, type EventName, slugFromPath, type Source } from "./events.ts";

let source: Source | undefined;

/**
 * 예) track("complete", "dopamine"). slug를 비우면 현재 주소에서 정한다.
 * pageview는 레이아웃이 자동으로 보내므로 직접 부르지 않는다. 실패는 조용히 무시한다.
 */
export function track(event: EventName, slug?: string): void {
  if (typeof window === "undefined") return;
  // 첫 호출 때의 유입 경로를 방문 내내 쓴다.
  source ??= detectSource(document.referrer, navigator.userAgent, window.location.host);
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, slug: slug ?? slugFromPath(window.location.pathname), source }),
    keepalive: true,
    referrerPolicy: "no-referrer",
  }).catch(() => {});
}
