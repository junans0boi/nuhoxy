"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { adsLoaded, type GuardedItems, isAdFree } from "@/lib/ads";
import { track, trackArrival } from "@/lib/analytics/track";

/** 주소가 바뀔 때마다 pageview 한 번, 문서를 열 때 친구 링크로 왔는지 한 번 */
export function PageViews({ items }: { items: GuardedItems }) {
  const pathname = usePathname();
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (sent.current === pathname) return;
    // 앞 화면의 광고 스크립트가 남아 있으면 문서를 새로 열어 없앤다. 방문은 새로 연 뒤에 센다.
    if (adsLoaded() && isAdFree(pathname, window.location.search, items)) {
      window.location.reload();
      return;
    }
    if (sent.current === null) trackArrival();
    sent.current = pathname;
    track("pageview");
  }, [pathname, items]);

  return null;
}
