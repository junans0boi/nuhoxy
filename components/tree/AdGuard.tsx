"use client";

import { useEffect } from "react";

/**
 * 다른 화면에서 불러온 광고 스크립트가 남은 채 트리 화면으로 돌아오면(뒤로 가기 등)
 * 문서를 새로 연다. 광고 스크립트가 비공개 주소를 읽지 못하게 한다(D14).
 */
export function AdGuard() {
  useEffect(() => {
    if (document.querySelector('script[src*="adsbygoogle"], script[src*="googlesyndication"]')) {
      window.location.reload();
    }
  }, []);

  return null;
}
