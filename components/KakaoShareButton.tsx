"use client";

import Script from "next/script";
import { buttonClass } from "@/components/ui";

/** 카카오 JavaScript 키. 비어 있으면 카카오 버튼과 SDK를 쓰지 않는다. 빌드 때 고정된다. */
export const KAKAO_JS_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? "";

/** 카카오 JS SDK. 버전을 올리면 integrity 값도 함께 바꾼다(`openssl dgst -sha384 -binary | openssl base64 -A`). */
const SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";
const SDK_INTEGRITY = "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj";

interface KakaoSdk {
  init(key: string): void;
  isInitialized(): boolean;
  Share: { sendScrap(options: { requestUrl: string }): void };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

function ready(): KakaoSdk | null {
  const kakao = window.Kakao;
  if (!kakao || !KAKAO_JS_KEY) return null;
  try {
    if (!kakao.isInitialized()) kakao.init(KAKAO_JS_KEY);
    return kakao;
  } catch {
    return null;
  }
}

/**
 * 카카오톡 공유 버튼. 키가 있을 때만 쓴다(`KAKAO_JS_KEY`). 공유 내용은 주소의 OG 태그에서 가져온다.
 * SDK를 못 불러왔거나 공유가 실패하면 `onFallback`(Web Share·링크 복사)으로 넘긴다.
 */
export function KakaoShareButton({
  url,
  label,
  onShared,
  onFallback,
  className = buttonClass("kakao"),
}: {
  /** 공유할 주소. "/t/dopamine"처럼 써도 된다. 카카오 앱 설정에 등록한 도메인이어야 한다. */
  url: string;
  /** 버튼에 적는 말 */
  label: string;
  onShared?: () => void;
  onFallback: () => void;
  className?: string;
}) {
  function share() {
    const kakao = ready();
    if (!kakao) {
      onFallback();
      return;
    }
    try {
      kakao.Share.sendScrap({ requestUrl: new URL(url, window.location.origin).href });
      onShared?.();
    } catch {
      onFallback();
    }
  }

  return (
    <>
      <Script
        src={SDK_URL}
        integrity={SDK_INTEGRITY}
        crossOrigin="anonymous"
        strategy="lazyOnload"
        onReady={() => {
          ready();
        }}
      />
      <button type="button" onClick={share} className={className}>
        {label}
      </button>
    </>
  );
}
