"use client";

import { useSyncExternalStore } from "react";
import { CopyButton } from "@/components/CopyButton";
import { SECONDARY_BUTTON } from "@/components/ui";
import { track } from "@/lib/analytics/track";

const noSubscribe = () => () => {};

/** 지금 보고 있는 사이트의 전체 주소. 서버에서 그릴 때는 경로만 쓴다. */
export function useAbsoluteUrl(path: string): string {
  return useSyncExternalStore(
    noSubscribe,
    () => new URL(path, window.location.origin).href,
    () => path,
  );
}

/** 주소를 보여주고 복사한다. 복사가 막힌 인앱 브라우저에서도 길게 눌러 가져갈 수 있다. */
export function LinkBox({ label, path, copyLabel }: { label: string; path: string; copyLabel: string }) {
  const url = useAbsoluteUrl(path);
  return (
    <div className="flex flex-col gap-2">
      <input
        readOnly
        aria-label={label}
        value={url}
        onFocus={(event) => event.target.select()}
        className="w-full rounded-lg border border-field-border bg-bg p-3 text-base text-text-muted"
      />
      <CopyButton text={path} label={copyLabel} />
    </div>
  );
}

/** 편지 링크(공개 주소) 공유. 비공개 링크에는 쓰지 않는다. */
export function LetterLinkShare({ treeId }: { treeId: string }) {
  const path = `/tree/${treeId}`;
  const url = useAbsoluteUrl(path);
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  async function share() {
    try {
      await navigator.share({ url, text: "내 크리스마스 트리에 편지를 달아 줘 🎄" });
      track("share", "tree");
    } catch {
      // 공유 창을 닫았거나 막힌 경우에는 아래 복사 버튼을 쓴다.
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <LinkBox label="편지 링크" path={path} copyLabel="편지 링크 복사" />
      {canShare && (
        <button type="button" onClick={share} className={SECONDARY_BUTTON}>
          편지 링크 공유하기
        </button>
      )}
    </div>
  );
}
