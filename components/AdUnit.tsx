"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADSENSE_SLOT, type GuardedItems, isAdFree, markAdsLoaded } from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** 광고 요청 한 번. 주소가 바뀌면 key로 새로 만들어진다. */
function Request() {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    markAdsLoaded();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 광고 차단기 등으로 실패해도 화면은 그대로 둔다.
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: "block", width: "100%", height: 250 }}
      data-ad-client={ADSENSE_CLIENT}
      data-ad-slot={ADSENSE_SLOT}
    />
  );
}

/** AdSlot의 브라우저 쪽. 문항 화면과 광고를 막는 화면에서는 넣어도 그리지 않는다. */
export function AdUnit({ items }: { items: GuardedItems }) {
  const pathname = usePathname();
  // 쿼리가 있는 채점표에서는 kinds/pick이 광고를 뺀다.
  if (pathname.endsWith("/play") || isAdFree(pathname, "", items)) return null;

  return (
    <aside aria-label="광고" className="my-16 w-full">
      <p className="mb-1.5 text-sm font-bold text-muted">광고</p>
      {/* 광고가 늦게 오거나 비어도 자리가 보이도록 바탕을 깐다. */}
      <div className="h-[250px] w-full overflow-hidden rounded-[18px] bg-soft">
        <Request key={pathname} />
      </div>
      <Script
        id="adsense"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT ?? "")}`}
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </aside>
  );
}
