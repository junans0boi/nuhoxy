"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { LateNotice } from "@/components/play/LateNotice";
import { COLUMN, TEXT_BUTTON } from "@/components/ui";
import { COLORS, type ColorKey } from "@/lib/content/types";

const subscribeNever = () => () => {};

/**
 * 문항 화면의 틀: 콘텐츠 색 바탕, 이전·몇 번째·나가기, 칸으로 나뉜 진행 막대.
 * 사이트 머리막대, 푸터, 광고가 없다.
 */
export function PlayFrame({
  slug,
  color,
  index,
  total,
  onBack,
  footer,
  children,
}: {
  slug: string;
  color: ColorKey;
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
  // 서버가 만든 화면은 늘 1번 문항이다. 풀던 자리를 읽기 전에는 색만 보여, 새로고침할 때 1번이 스치지 않는다.
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);
  return (
    // 고른 보기가 커지고 "탁" 딱지가 튀어나오는 순간에도 화면이 옆으로 밀리지 않게 가로로 넘친 것은 자른다.
    <main className="relative flex min-h-dvh flex-col overflow-x-clip" style={{ backgroundColor: COLORS[color] }}>
      {!ready && <LateNotice className="absolute inset-x-0 top-[30dvh]" />}
      <div className={`${COLUMN} flex-1 ${footer ? "pb-5" : "pb-8"} ${ready ? "" : "invisible"}`}>
        <div className="grid min-h-[52px] grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button type="button" onClick={onBack} disabled={index === 0} className={`${TEXT_BUTTON} -ml-1 justify-self-start whitespace-nowrap`}>
            이전
          </button>
          <span aria-hidden="true" className="font-extrabold tabular-nums">
            {index + 1} / {total}
          </span>
          <Link href={`/t/${slug}`} className={`${TEXT_BUTTON} -mr-1 justify-self-end whitespace-nowrap`}>
            나가기
          </Link>
        </div>
        <div
          role="progressbar"
          aria-label="진행"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          aria-valuetext={`${total}문항 중 ${index + 1}번째`}
          className="flex gap-1"
        >
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-[7px] flex-1 rounded-full ${i <= index ? "bg-ink" : "bg-ink/15"}`} />
          ))}
        </div>
        {children}
      </div>
      {footer && (
        <div className="rounded-t-[26px] bg-paper pt-5 pb-4">
          <div className={COLUMN}>{footer}</div>
        </div>
      )}
    </main>
  );
}
