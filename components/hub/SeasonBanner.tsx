"use client";

import { useSyncExternalStore } from "react";
import { treePhase } from "@/lib/tests/hub";

const COPY = {
  before: ["크리스마스 자정, 내 트리에 누가 뭘 달았는지 공개된다", "트리 만들고 편지 받기"],
  open: ["크리스마스 트리 편지가 열렸어", "내 트리 확인하러 가기"],
} as const;

const noSubscribe = () => () => {};

/** 트리 편지 시즌 배너. 삭제일이 지나면 사라진다. */
export function SeasonBanner() {
  const phase = useSyncExternalStore(
    noSubscribe,
    () => treePhase(Date.now()),
    () => "before" as const,
  );
  if (phase === "closed") return null;
  const [title, action] = COPY[phase];

  return (
    // next/link를 쓰지 않는다: 광고 스크립트가 트리 화면에 남지 않게 새로 불러온다(D14).
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/tree" className="block rounded-2xl border border-border-strong bg-bg p-5 transition-colors duration-[120ms] hover:bg-surface">
      <span className="text-3xl" aria-hidden>
        🎄
      </span>
      <span className="mt-2 block text-lg leading-snug font-extrabold">{title}</span>
      <span className="mt-2 block text-sm font-bold underline underline-offset-4">{action} →</span>
    </a>
  );
}
