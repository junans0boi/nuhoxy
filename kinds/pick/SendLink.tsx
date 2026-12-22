"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import { copyText } from "@/lib/share/clipboard";

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/**
 * 링크를 보내는 큰 버튼과 링크 복사.
 * 공유 창이 없거나 실패하면 복사하고, 복사도 막히면 주소를 직접 고를 수 있게 보여 준다.
 * 보낼 주소가 바뀌면 key로 새로 만들어 앞의 "복사했어요"가 남지 않게 한다.
 */
export function SendLink({ slug, path, text, label }: { slug: string; path: string; text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");

  async function copy(full: string) {
    const copied = await copyText(full);
    if (copied) track("share", slug);
    setUrl(full);
    setState(copied ? "copied" : "manual");
  }

  async function send() {
    const full = new URL(path, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ text, url: full });
        track("share", slug);
        return;
      } catch (error) {
        if (isAbort(error)) return;
      }
    }
    await copy(full);
  }

  return (
    <div>
      <button type="button" onClick={send} className={buttonClass("ink")}>
        {label}
      </button>
      <button type="button" onClick={() => copy(new URL(path, window.location.origin).href)} className={`${buttonClass("soft")} mt-2.5`}>
        링크 복사
      </button>
      <p aria-live="polite" className="mt-2.5 text-center font-bold empty:hidden">
        {state === "copied" && "복사했어요. 친구와의 대화방에 붙여 넣어 주세요."}
        {state === "manual" && "아래 주소를 길게 눌러 복사해 주세요."}
      </p>
      {state === "manual" && (
        <input
          readOnly
          aria-label="보낼 주소"
          value={url}
          // 나타나자마자 골라 둔다. 다시 눌러도 전체가 골라진다.
          ref={(input) => input?.select()}
          onFocus={(event) => event.target.select()}
          className="mt-2 min-h-12 w-full rounded-[14px] border border-muted bg-paper px-3.5 text-base text-ink"
        />
      )}
    </div>
  );
}
