"use client";

import { useSyncExternalStore } from "react";
import { ExitLink } from "@/components/play/ExitLink";
import { LateNotice } from "@/components/play/LateNotice";
import { buttonClass, COLUMN } from "@/components/ui";

const subscribeNever = () => () => {};

/**
 * 문항 화면의 틀: 이전, 몇 번째, 칸으로 나뉜 진행 막대, 나가기.
 * 사이트 머리막대, 푸터, 광고가 없다.
 */
export function PlayFrame({
  slug,
  index,
  total,
  onBack,
  footer,
  children,
}: {
  slug: string;
  /** 지금 문항(0부터) */
  index: number;
  total: number;
  onBack: () => void;
  /**
   * 문항 아래의 흰 종이. 화면이 넉넉하면 맨 아래에 붙어 보인다.
   * 화면에 붙여 두지 않고 흐름 안에 둔다. 작은 화면이나 큰 글자에서 보기를 덮거나 해설을 안쪽 스크롤에 가두지 않는다.
   */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  // 서버가 만든 화면은 늘 1번 문항이다. 풀던 자리를 읽기 전에는 책상만 보여, 새로고침할 때 1번이 스치지 않는다.
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);
  return (
    <main className="relative flex min-h-dvh flex-col overflow-x-clip">
      {!ready && <LateNotice className="absolute inset-x-0 top-[30dvh]" />}
      <div className={`${COLUMN} flex-1 ${footer ? "pb-5" : "pb-8"} ${ready ? "" : "invisible"}`}>
        {/* 좁은 화면이나 큰 글자에서는 진행 막대가 버튼 아래 한 줄로 내려간다. */}
        <div className="@container pt-2 pb-4">
          <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2.5 @min-[20rem]:gap-y-1.5">
            <button
              type="button"
              onClick={onBack}
              disabled={index === 0}
              aria-label="이전"
              className={`${buttonClass("key", "sm")} min-h-[48px]! w-[48px] px-0! @min-[20rem]:row-span-2`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 5.5L8 12l6.5 6.5" />
              </svg>
            </button>
            <span aria-hidden="true" className="text-center text-[min(1rem,6vw)] font-extrabold whitespace-nowrap tabular-nums @min-[20rem]:self-end @min-[20rem]:text-left">
              {index + 1} / {total}
            </span>
            <span className="@min-[20rem]:row-span-2">
              <ExitLink slug={slug} />
            </span>
            <div
              role="progressbar"
              aria-label="진행"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-valuetext={`${total}문항 중 ${index + 1}번째`}
              className="col-span-3 flex gap-[3px] @min-[20rem]:col-span-1 @min-[20rem]:col-start-2 @min-[20rem]:row-start-2 @min-[20rem]:self-start"
            >
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`h-2 flex-1 rounded-full ${i < index ? "bg-ink" : i === index ? "border-2 border-ink bg-hi" : "bg-ink/15"}`} />
              ))}
            </div>
          </div>
        </div>
        {children}
      </div>
      {footer && (
        <div className="border-t border-line bg-paper pt-5 pb-5">
          <div className={COLUMN}>{footer}</div>
        </div>
      )}
    </main>
  );
}
