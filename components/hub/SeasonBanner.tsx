"use client";

import { useSyncExternalStore } from "react";
import { EmojiTile } from "@/components/EmojiTile";
import { TREE_ITEM, TREE_NOTICE, treePhase, type TreePhase } from "@/lib/tests/hub";

const noSubscribe = () => () => {};

/** 홈은 정적 화면이라 시즌 문구는 브라우저 시각으로 고른다. 서버 HTML은 공개 전 문구다. */
export function useTreePhase(): TreePhase {
  return useSyncExternalStore(
    noSubscribe,
    () => treePhase(Date.now()),
    () => "before" as const,
  );
}

/**
 * 트리 편지 시즌 알림 한 줄(목업 `.notice`). 삭제일이 지나면 그리지 않는다.
 * PC에서는 마우스를 올리거나 포커스하면 상세 패널에 트리 안내가 나온다.
 */
export function SeasonBanner({
  phase,
  selected = false,
  onPick,
  onHover,
}: {
  phase: TreePhase;
  selected?: boolean;
  onPick?: () => void;
  onHover?: () => void;
}) {
  if (phase === "closed") return null;
  const { when, title, action } = TREE_NOTICE[phase];

  return (
    // next/link를 쓰지 않는다: 광고 스크립트가 트리 화면에 남지 않게 새로 불러온다(D14).
    <a
      href={TREE_ITEM.href}
      data-selected={selected || undefined}
      onFocus={onPick}
      onMouseEnter={onHover}
      className="mb-3 flex w-full items-center gap-4 rounded-2xl border border-border bg-bg p-3.5 transition-colors duration-[120ms] hover:bg-surface lg:px-[18px] lg:py-4 lg:data-[selected]:border-border-strong lg:data-[selected]:bg-surface"
    >
      <EmojiTile emoji={TREE_ITEM.emoji} color={TREE_ITEM.color} size={44} className="lg:hidden" />
      <EmojiTile emoji={TREE_ITEM.emoji} color={TREE_ITEM.color} className="hidden lg:grid" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-[1.4] font-bold text-text-muted">{when}</span>
        <span className="mt-0.5 block text-base leading-[1.45] font-bold">{title}</span>
      </span>
      <span className="hidden flex-none text-sm font-bold text-text-muted lg:block">{action} →</span>
    </a>
  );
}
