"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { SECONDARY_BUTTON } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import type { CardSpec } from "@/lib/card/layout";
import { renderCard } from "@/lib/card/render";
import { copyText } from "@/lib/share/clipboard";

interface Prepared {
  key: string;
  file: File;
  dataUrl: string;
}

async function prepare(key: string, fileName: string): Promise<Prepared> {
  const canvas = await renderCard(JSON.parse(key) as CardSpec);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("failed to encode card");
  return {
    key,
    file: new File([blob], `${fileName}.png`, { type: "image/png" }),
    // 인앱 브라우저의 "길게 눌러 저장"은 blob 주소보다 data 주소가 잘 된다.
    dataUrl: canvas.toDataURL("image/png"),
  };
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export interface ShareActionsProps {
  card: CardSpec;
  /** 공유·복사할 주소. "/t/love"처럼 써도 된다. 비밀 키가 든 주소를 넣지 않는다. */
  shareUrl: string;
  shareText?: string;
  /** 저장 파일 이름(확장자 제외) */
  fileName?: string;
  /** 측정에 쓸 콘텐츠 이름. 비우면 현재 주소에서 정한다. */
  slug?: string;
}

/** 카드 저장 · 공유하기 · 링크 복사 (C3) */
export function ShareActions({ card, shareUrl, shareText, fileName = "nuhoxy", slug }: ShareActionsProps) {
  const key = JSON.stringify(card);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [showImage, setShowImage] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const closeButton = useRef<HTMLButtonElement>(null);

  // 공유 창은 누른 직후에만 열 수 있어 카드를 미리 만들어 둔다.
  useEffect(() => {
    let cancelled = false;
    prepare(key, fileName).then(
      (result) => !cancelled && setPrepared(result),
      () => !cancelled && setFailedKey(key),
    );
    return () => {
      cancelled = true;
    };
  }, [key, fileName]);

  useEffect(() => {
    if (!showImage) return;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setShowImage(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showImage]);

  const ready = prepared?.key === key ? prepared : null;
  const failed = failedKey === key;

  function markSaved() {
    setSaved(true);
    track("save", slug);
  }

  async function save() {
    if (!ready) return;
    const data = { files: [ready.file] };
    if (navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
        markSaved();
        return;
      } catch (error) {
        if (isAbort(error)) return;
      }
    }
    setShowImage(true);
    markSaved();
  }

  const absoluteUrl = () => new URL(shareUrl, window.location.origin).href;

  async function share() {
    const url = absoluteUrl();
    if (navigator.share) {
      try {
        await navigator.share({ url, text: shareText });
        track("share", slug);
        return;
      } catch (error) {
        if (isAbort(error)) return;
      }
    }
    if (await copyText(url)) {
      setMessage("링크를 복사했어요. 원하는 곳에 붙여 넣어 주세요.");
      track("share", slug);
    } else {
      setMessage(`아래 주소를 길게 눌러 복사해 주세요. ${url}`);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={save}
        disabled={!ready}
        className="min-h-14 w-full rounded-lg bg-accent px-4 py-4 text-lg font-extrabold text-bg disabled:opacity-50"
      >
        {failed ? "카드를 만들지 못했어요" : ready ? "카드 저장" : "카드 만드는 중…"}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={share} className={SECONDARY_BUTTON}>
          공유하기
        </button>
        <CopyButton text={shareUrl} onCopy={() => track("share", slug)} />
      </div>

      <p className="text-center text-sm break-all text-text-muted" aria-live="polite">
        {message || (saved ? "스토리에 올릴 때 링크 스티커로 주소를 붙여 주세요." : "")}
      </p>
      {/* 인앱 브라우저는 공유 창이 성공으로 끝나도 저장되지 않을 수 있어 직접 저장할 길을 남긴다. */}
      {saved && ready && (
        <button type="button" onClick={() => setShowImage(true)} className="min-h-11 text-sm text-text-muted underline">
          저장이 안 됐나요? 이미지로 보기
        </button>
      )}

      {showImage && ready && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="카드 이미지"
          className="fixed inset-0 z-50 flex flex-col items-center gap-3 overflow-y-auto bg-bg p-4"
        >
          <p className="text-center font-bold">이미지를 길게 눌러 저장해 주세요</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- 기기에서 만든 data 주소 */}
          <img src={ready.dataUrl} alt={card.title} className="max-h-[65dvh] w-auto rounded-lg border border-border" />
          <p className="text-center text-sm text-text-muted">스토리에 올린 뒤 링크 스티커를 붙여 주세요.</p>
          <p className="text-center text-sm text-text-muted">
            길게 눌러도 저장이 안 되면 화면을 캡처하거나, 앱의 메뉴에서 외부 브라우저로 열어 주세요.
          </p>
          <div className="flex w-full max-w-sm flex-col gap-2">
            <CopyButton text={shareUrl} onCopy={() => track("share", slug)} />
            <a href={ready.dataUrl} download={ready.file.name} className={`${SECONDARY_BUTTON} text-center`}>
              파일로 내려받기
            </a>
            <button ref={closeButton} type="button" onClick={() => setShowImage(false)} className={SECONDARY_BUTTON}>
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
