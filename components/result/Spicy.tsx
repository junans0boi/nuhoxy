"use client";

import { useEffect, useSyncExternalStore } from "react";
import { markSpicy, track } from "@/lib/analytics/track";
import type { Spicy } from "@/lib/content/types";
import { keepQuotes } from "@/lib/design/text";

/**
 * 매운맛을 고른 결과 화면. 맵기 고르기와 저장 버튼이 서로 떨어져 있어 둘이 함께 읽는다.
 * 고른 맵기는 그 화면이 떠 있는 동안만 기억한다. 새로 고치거나 다른 화면으로 가면 순한맛부터다.
 */
let chosen: { slug: string; spicy: Spicy } | null = null;
const listeners = new Set<() => void>();

function choose(next: typeof chosen) {
  chosen = next;
  // 매운맛을 고른 동안의 저장과 공유는 spicy_save, spicy_share로도 센다.
  markSpicy(next?.slug ?? null);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** 저장 그림에 넣을 매운맛. 순한맛이거나 매운맛이 없는 편이면 undefined */
export function useChosenSpicy(slug: string): Spicy | undefined {
  const value = useSyncExternalStore(subscribe, () => chosen, () => null);
  return value?.slug === slug ? value.spicy : undefined;
}

/** 한 덩어리로 보이는 키 버튼의 반쪽. 초점 테두리가 옆 칸에 가리지 않게 위로 올린다. */
const SEGMENT = "min-h-[52px] px-2 text-base leading-[1.2] font-extrabold focus-visible:relative focus-visible:z-10";

/**
 * 판정서 아래의 "순한맛 / 매운맛". 처음엔 순한맛이고, 매운맛을 누른 뒤에만 아래에 추가 증거가 펼쳐져 처음 그림은 밀리지 않는다.
 */
export function SpicyPicker({ slug, spicy }: { slug: string; spicy: Spicy }) {
  const hot = useChosenSpicy(slug) !== undefined;
  // 화면을 떠나면 순한맛으로 돌아간다.
  useEffect(
    () => () => {
      if (chosen?.slug === slug) choose(null);
    },
    [slug],
  );

  const pick = (next: boolean) => {
    if (next === hot) return;
    choose(next ? { slug, spicy } : null);
    if (next) track("spicy_open", slug);
  };

  return (
    <div className="mt-4">
      <div role="group" aria-label="맵기 고르기" className="grid grid-cols-2 rounded-[14px] border-2 border-ink bg-paper shadow-[0_3px_0_var(--ink)]">
        <button type="button" aria-pressed={!hot} onClick={() => pick(false)} className={`${SEGMENT} rounded-l-[11px] ${hot ? "hover:bg-desk" : "bg-ink text-paper"}`}>
          순한맛
        </button>
        <button
          type="button"
          aria-pressed={hot}
          onClick={() => pick(true)}
          className={`${SEGMENT} rounded-r-[11px] border-l-2 border-ink ${hot ? "bg-spicy text-paper" : "text-spicy-ink hover:bg-desk"}`}
        >
          매운맛
        </button>
      </div>
      {/* 화면 읽기 프로그램이 누른 뒤 붙은 줄을 읽게, 비어 있는 자리를 처음부터 둔다. 비어 있으면 높이가 없다. */}
      <div aria-live="polite">{hot && <SpicyLines spicy={spicy} />}</div>
    </div>
  );
}

/** 추가 증거. 저장 그림에도 같은 줄이 같은 차례로 들어간다(lib/card/layout.ts). */
function SpicyLines({ spicy }: { spicy: Spicy }) {
  return (
    <section className="mt-4 rounded-2xl bg-spicy-soft p-4 leading-[1.45]">
      <h2 className="text-[1.0625rem] font-extrabold text-spicy-ink">추가 증거 {spicy.lines.length}건</h2>
      <ol className="mt-2.5 flex flex-col gap-2">
        {spicy.lines.map((line, i) => (
          <li
            key={line}
            // 누른 뒤 하나씩 나타난다. 움직임을 줄인 기기에서는 바로 보인다.
            style={{ transitionDelay: `${i * 110}ms` }}
            className="flex flex-wrap gap-x-3 rounded-xl bg-paper px-3.5 py-2.5 transition-[opacity,translate] duration-200 starting:translate-y-2 starting:opacity-0"
          >
            <span className="flex-none pt-0.5 text-[0.8125rem] font-extrabold tabular-nums text-spicy-ink">증거 {i + 1}</span>
            <span className="flex-[1_1_9rem] font-bold text-balance">{keepQuotes(line)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[0.9375rem] text-balance">
        <b className="block text-[0.8125rem] font-extrabold text-spicy-ink">변호인 한마디</b>
        {keepQuotes(spicy.defense)}
      </p>
    </section>
  );
}
