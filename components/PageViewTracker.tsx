"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics/track";

/** 주소가 바뀔 때마다 pageview 한 번 */
export function PageViewTracker() {
  const pathname = usePathname();
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (sent.current === pathname) return;
    sent.current = pathname;
    track("pageview");
  }, [pathname]);

  return null;
}
