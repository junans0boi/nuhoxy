"use client";

import { useState } from "react";
import { KAKAO_JS_KEY, KakaoShareButton } from "@/components/KakaoShareButton";
import { buttonClass } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import { copyText } from "@/lib/share/clipboard";
import { sendLink } from "@/lib/share/send";

/** 렌더 때마다 새로 만들지 않아 칸이 처음 나타날 때 한 번만 불린다. */
const selectAll = (input: HTMLInputElement | null) => input?.select();

/**
 * 링크를 보내는 큰 버튼과 링크 복사. 카카오 키가 있으면 큰 버튼이 카카오톡 공유가 된다.
 * 보낼 주소가 바뀌면 key로 새로 만들어 앞의 "복사했어요"가 남지 않게 한다.
 */
export function SendLink({
  slug,
  path,
  text,
  label,
  kakaoLabel = "카톡으로 보내기",
  beside,
}: {
  /** 측정에 쓸 콘텐츠 이름 */
  slug: string;
  /** 보낼 주소. "/t/dopamine"처럼 쓴다. */
  path: string;
  /** 링크와 같이 가는 말. 카카오톡 공유에는 주소의 미리보기만 간다. */
  text: string;
  label: string;
  kakaoLabel?: string;
  /** 링크 복사 왼쪽에 나란히 놓는 버튼 */
  beside?: React.ReactNode;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const fullUrl = () => new URL(path, window.location.origin).href;

  async function send() {
    const result = await sendLink({ url: fullUrl(), text });
    if (result === "sent" || result === "copied") track("share", slug);
    if (result === "copied" || result === "manual") show(result);
  }

  async function copy() {
    const copied = await copyText(fullUrl());
    if (copied) track("share", slug);
    show(copied ? "copied" : "manual");
  }

  function show(next: "copied" | "manual") {
    setUrl(fullUrl());
    setState(next);
  }

  return (
    <div>
      {KAKAO_JS_KEY ? (
        <KakaoShareButton url={path} label={kakaoLabel} onShared={() => track("share", slug)} onFallback={send} />
      ) : (
        <button type="button" onClick={send} className={buttonClass("ink")}>
          {label}
        </button>
      )}
      {/* 글자를 키워 두 칸이 좁아지면 위아래로 놓인다. */}
      <div className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5">
        {beside}
        <button type="button" onClick={copy} className={buttonClass("soft")}>
          링크 복사
        </button>
      </div>
      {/* 비어 있어도 접근성 트리에 있어야 글이 들어올 때 읽힌다. 자리는 차지하지 않는다. */}
      <p aria-live="polite" className="mt-2.5 text-center leading-[1.45] font-bold text-balance empty:mt-0">
        {state === "copied" && "복사했어요. 친구와의 대화방에 붙여 넣어 주세요."}
        {state === "manual" && "아래 주소를 길게 눌러 복사해 주세요."}
      </p>
      {state === "manual" && (
        <input
          readOnly
          aria-label="보낼 주소"
          value={url}
          // 나타나자마자 골라 둔다. 다시 눌러도 전체가 골라진다.
          ref={selectAll}
          onFocus={(event) => event.target.select()}
          className="mt-2 min-h-12 w-full rounded-[14px] border border-muted bg-paper px-3.5 text-base text-ink"
        />
      )}
    </div>
  );
}
