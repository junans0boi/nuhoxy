"use client";

import { useEffect, useRef, useState } from "react";
import { SendLink } from "@/components/SendLink";
import { buttonClass } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import type { CardSpec } from "@/lib/card/layout";
import { renderCard } from "@/lib/card/render";
import { renderVersus } from "@/lib/card/render-versus";
import { isVersusSpec, type VersusSpec } from "@/lib/card/versus";
import { download, isInApp, saveWay, thisBrowser } from "@/lib/share/save";
import { isClosed } from "@/lib/share/send";

interface Prepared {
  key: string;
  file: File;
  dataUrl: string;
}

async function prepare(key: string, fileName: string): Promise<Prepared> {
  const spec = JSON.parse(key) as CardSpec | VersusSpec;
  const canvas = await (isVersusSpec(spec) ? renderVersus(spec) : renderCard(spec));
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("failed to encode card");
  return {
    key,
    file: new File([blob], `${fileName}.png`, { type: "image/png" }),
    // 인앱 브라우저의 "길게 눌러 저장"은 blob 주소보다 data 주소가 잘 된다.
    dataUrl: canvas.toDataURL("image/png"),
  };
}

/**
 * 그림을 공유 창으로 넘길 때 같이 넘길 것. 링크 글까지 받는 앱이면 글과 주소도 넘기고, 아니면 그림만 넘긴다.
 * 받는 앱이 글을 버리거나, 사진 앱 저장이 빠질 수 있어 실제 휴대폰에서 확인해야 한다.
 */
function shareData(file: File, text: string, path: string): ShareData {
  const withLink = { files: [file], text, url: new URL(path, window.location.origin).href };
  return navigator.canShare?.(withLink) ? withLink : { files: [file] };
}

/** 친구에게 보내기, 이미지 저장, 링크 복사. send가 false면 이미지 저장만 */
export function ShareActions({
  slug,
  card,
  shareUrl,
  shareText,
  label = "친구에게 보내기",
  saveLabel = "이미지 저장",
  fileName,
  storyHint = true,
  send = true,
}: {
  /** 측정에 쓸 콘텐츠 이름 */
  slug: string;
  card: CardSpec | VersusSpec;
  /** 공유하고 복사할 주소. "/t/dopamine"처럼 쓴다. */
  shareUrl: string;
  shareText: string;
  label?: string;
  /** 저장 파일 이름(확장자 제외) */
  fileName: string;
  /** 스토리에 링크를 거는 법을 알려 준다. 저장하기 전에도 보인다. */
  storyHint?: boolean;
  saveLabel?: string;
  /** 링크 보내기와 복사를 같이 둔다. */
  send?: boolean;
}) {
  const key = JSON.stringify(card);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [showImage, setShowImage] = useState(false);
  /** 저장을 한 번 눌러 봤다. 공유 창을 그냥 닫은 것도 센다. */
  const [tried, setTried] = useState(false);

  // 공유 창은 누른 직후에만 열 수 있어 이미지를 미리 만들어 둔다.
  useEffect(() => {
    let cancelled = false;
    prepare(key, fileName).then(
      (result) => !cancelled && setPrepared(result),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [key, fileName, attempt]);

  const ready = prepared?.key === key ? prepared : null;

  function finish() {
    setTried(true);
    track("save", slug);
  }

  async function save() {
    if (!ready) {
      setFailed(false);
      setAttempt(attempt + 1);
      return;
    }
    const way = saveWay(thisBrowser(ready.file));
    if (way === "download") {
      download(ready.file);
      return finish();
    }
    if (way === "share") {
      try {
        await navigator.share(shareData(ready.file, shareText, shareUrl));
        return finish();
      } catch (error) {
        // 닫은 것은 오류가 아니다. 저장할 다른 길만 아래에 보여 준다.
        if (isClosed(error)) return setTried(true);
      }
    }
    setShowImage(true);
    finish();
  }

  const saveButton = (
    <button type="button" onClick={save} disabled={!ready && !failed} className={buttonClass(send ? "soft" : "ink")}>
      {ready ? saveLabel : failed ? "이미지 다시 만들기" : "만드는 중…"}
    </button>
  );
  return (
    <div>
      {send ? <SendLink slug={slug} path={shareUrl} text={shareText} label={label} beside={saveButton} /> : saveButton}
      {storyHint && (
        <p className="mt-2.5 text-center text-sm leading-normal text-balance text-muted">
          스토리에 올릴 때는 ‘링크 복사’를 누른 다음 링크 스티커에 붙여 넣어 주세요.
        </p>
      )}
      {/* 인앱 브라우저는 공유 창이 성공으로 끝나도 저장되지 않을 수 있어 직접 저장할 길을 남긴다. */}
      {tried && ready && (
        <p className="text-center">
          <button type="button" onClick={() => setShowImage(true)} className="min-h-11 px-2 text-sm font-bold underline underline-offset-4">
            저장이 안 됐나요? 이미지로 보기
          </button>
        </p>
      )}
      {showImage && ready && <SaveDialog image={ready} alt={altOf(card)} onClose={() => setShowImage(false)} />}
    </div>
  );
}

const altOf = (card: CardSpec | VersusSpec) =>
  isVersusSpec(card) ? `${card.headline}. 나는 ${card.me.title}, 친구는 ${card.friend.title}` : `${card.title}. ${card.say}`;

/** 이미지를 띄워 두고 꾹 눌러 저장하게 한다. */
function SaveDialog({ image, alt, onClose }: { image: Prepared; alt: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = dialog.current;
    // 오래된 브라우저에는 showModal이 없다. 그래도 화면은 덮는다.
    if (element?.showModal) element.showModal();
    else element?.setAttribute("open", "");
    heading.current?.focus({ preventScroll: true });
    // 화면에서 사라지기 전에 닫아야 초점이 눌렀던 버튼으로 돌아간다.
    return () => element?.close?.();
  }, []);

  return (
    <dialog
      ref={dialog}
      // 개발 모드는 효과를 두 번 돌려 닫았다 다시 연다. 그때 늦게 오는 닫힘 신호는 무시한다.
      onClose={() => !dialog.current?.open && onClose()}
      aria-labelledby="save-title"
      className="fixed inset-0 z-50 m-0 h-full max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-paper p-4 text-ink"
    >
      <div className="flex flex-col items-center gap-3">
        <h2 ref={heading} id="save-title" tabIndex={-1} className="text-center text-lg font-extrabold">
          이미지를 꾹 눌러 저장해 주세요
        </h2>
        {/* eslint-disable-next-line @next/next/no-img-element -- 기기에서 만든 data 주소 */}
        <img src={image.dataUrl} alt={alt} className="max-h-[66dvh] w-auto rounded-[18px]" />
        <p className="text-center text-sm leading-normal text-muted">꾹 눌러도 저장이 안 되면 화면을 캡처해 주세요.</p>
        <div className="flex w-full max-w-sm flex-col gap-2.5">
          {!isInApp(thisBrowser(image.file)) && (
            <button type="button" onClick={() => download(image.file)} className={buttonClass("soft")}>
              파일로 내려받기
            </button>
          )}
          <button type="button" onClick={onClose} className={buttonClass("ink")}>
            닫기
          </button>
        </div>
      </div>
    </dialog>
  );
}
