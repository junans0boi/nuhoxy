"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { buttonClass, COLUMN, TEXT_BUTTON } from "@/components/ui";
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
  /** 화면 아래에 붙어 있는 흰 종이. 글이 길어도 늘 보인다. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  // 서버가 만든 화면은 늘 1번 문항이다. 풀던 자리를 읽기 전에는 색만 보여, 새로고침할 때 1번이 스치지 않는다.
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);
  return (
    <main className="relative flex min-h-dvh flex-col" style={{ backgroundColor: COLORS[color] }}>
      {!ready && (
        // 스크립트가 늦거나 막혔을 때만 보인다. 주소를 새로 여는 보통 링크라 스크립트 없이도 눌린다.
        <div className={`${COLUMN} absolute inset-x-0 top-[30dvh] animate-late! text-center`}>
          <p className="text-lg leading-[1.45] font-bold text-balance">문항을 아직 못 불러왔어요. 연결을 확인하고 다시 열어 주세요.</p>
          <a href={`/t/${slug}/play`} className={`${buttonClass("ink")} mt-5`}>
            다시 불러오기
          </a>
        </div>
      )}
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
        <div className="sticky bottom-0 rounded-t-[26px] bg-paper pt-5 pb-4">
          <div className={COLUMN}>{footer}</div>
        </div>
      )}
    </main>
  );
}
