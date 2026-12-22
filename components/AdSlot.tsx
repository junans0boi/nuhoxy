"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT;

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** 광고 요청 한 번. 주소가 바뀌면 key로 새로 만들어진다. */
function Unit() {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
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
      data-ad-client={CLIENT}
      data-ad-slot={SLOT}
    />
  );
}

/**
 * 고정 높이 광고 자리 (D25). 환경변수가 없으면 아무것도 그리지 않는다.
 * 위아래 64px 간격이 포함되어 있다(버튼 오클릭 방지). 버튼과 더 붙이지 말고, 화면당 하나만 둔다.
 * 트리와 진행 화면에는 넣지 않는다(넣어도 렌더링하지 않는다).
 */
export function AdSlot() {
  const pathname = usePathname();
  const blocked = pathname === "/tree" || pathname.startsWith("/tree/") || pathname.endsWith("/play");
  if (!CLIENT || !SLOT || blocked) return null;

  return (
    <aside aria-label="광고" className="my-16 w-full">
      <p className="mb-1.5 text-[13px] font-semibold text-text-muted">광고</p>
      {/* 광고가 늦게 오거나 비어도 자리가 보이도록 보조 면과 선을 깐다. */}
      <div className="h-[250px] w-full overflow-hidden rounded-xl border border-border bg-surface">
        <Unit key={pathname} />
      </div>
      <Script
        id="adsense"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(CLIENT)}`}
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </aside>
  );
}
