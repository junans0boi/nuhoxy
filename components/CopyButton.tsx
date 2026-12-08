"use client";

import { useState } from "react";
import { copyText } from "@/lib/share/clipboard";

export const SECONDARY_BUTTON =
  "min-h-12 w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm font-bold text-text-primary disabled:opacity-50";

/**
 * 글(주로 링크)을 복사하는 버튼. 복사가 막힌 브라우저에서는 직접 고를 수 있게 글을 보여준다.
 */
export function CopyButton({
  text,
  label = "링크 복사",
  className = SECONDARY_BUTTON,
  onCopy,
}: {
  /** 복사할 글. "/"로 시작하면 현재 사이트 주소를 붙인다. */
  text: string;
  label?: string;
  className?: string;
  onCopy?: () => void;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [value, setValue] = useState("");

  async function handleClick() {
    const full = text.startsWith("/") ? new URL(text, window.location.origin).href : text;
    setValue(full);
    if (await copyText(full)) {
      setState("copied");
      onCopy?.();
    } else {
      setState("manual");
    }
  }

  return (
    <div>
      <button type="button" className={className} onClick={handleClick}>
        <span aria-live="polite">{state === "copied" ? "복사했어요" : label}</span>
      </button>
      {state === "manual" && (
        <label className="mt-2 block text-xs text-text-muted">
          길게 눌러 복사해 주세요
          <input
            readOnly
            value={value}
            onFocus={(event) => event.target.select()}
            className="mt-1 w-full rounded border border-field-border bg-bg p-3 text-base text-text-primary"
          />
        </label>
      )}
    </div>
  );
}
