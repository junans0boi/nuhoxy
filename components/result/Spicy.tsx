"use client";

import { useEffect, useSyncExternalStore } from "react";
import { markSpicy, track } from "@/lib/analytics/track";
import { SPICY_LEAD } from "@/lib/card/layout";
import type { Spicy } from "@/lib/content/types";

/**
 * 매운맛을 고른 결과 화면. 맵기 고르기(색 칸)와 저장 버튼(흰 종이)이 서로 떨어져 있어 둘이 함께 읽는다.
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

const SEGMENT =
  "min-h-11 rounded-full px-1 text-base leading-[1.2] font-extrabold transition-[background-color,transform] duration-100 active:scale-[0.97]";

/**
 * 쪽지 아래의 "순한맛 / 매운맛". 처음엔 순한맛이고, 매운맛을 누른 뒤에만 아래가 펼쳐져 처음 그림은 밀리지 않는다.
 * 매운맛 줄은 1인칭이라 사이트가 "너 혹시…" 하고 묻고 그 아래 내 말풍선이 하나씩 탁 붙는 모양이다.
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
    <div className="mt-6">
      <div
        role="group"
        aria-label="맵기 고르기"
        className="sticker-box mx-auto grid w-full max-w-[17rem] grid-cols-2 gap-1 rounded-full border-[3px] border-ink bg-paper p-1 [--cut:3px]"
      >
        <button type="button" aria-pressed={!hot} onClick={() => pick(false)} className={`${SEGMENT} ${hot ? "hover:bg-soft" : "bg-ink text-paper"}`}>
          순한맛
        </button>
        <button type="button" aria-pressed={hot} onClick={() => pick(true)} className={`${SEGMENT} ${hot ? "bg-red text-ink" : "hover:bg-soft"}`}>
          매운맛
        </button>
      </div>
      {/* 화면 읽기 프로그램이 누른 뒤 붙은 줄을 읽게, 비어 있는 자리를 처음부터 둔다. 비어 있으면 높이가 없다. */}
      <div aria-live="polite">{hot && <SpicyLines spicy={spicy} />}</div>
    </div>
  );
}

/** 말풍선 딱지 셋은 번갈아 왼쪽, 오른쪽에 붙고 꼬리도 그쪽으로 난다. 저장 그림과 같은 차례다(lib/card/layout.ts). */
const BUBBLE_SIDE = [
  "self-start -rotate-[1.6deg] before:-left-[10px] before:border-b-[3px] before:border-l-[3px]",
  "self-end rotate-[1.3deg] before:-right-[10px] before:border-t-[3px] before:border-r-[3px]",
  "self-start -rotate-[1deg] before:-left-[10px] before:border-b-[3px] before:border-l-[3px]",
];

function SpicyLines({ spicy }: { spicy: Spicy }) {
  return (
    <div className="mt-5 text-left">
      <p className="font-extrabold">{SPICY_LEAD}</p>
      {/* 딱지가 크게 기운 채 떨어지는 동안 화면이 옆으로 넓어지지 않게 가로로 넘친 것은 자른다. 꼬리와 칼선은 안쪽 여백에 든다. */}
      <ul className="mt-2 flex flex-col gap-3.5 overflow-x-clip px-3 py-1">
        {spicy.lines.map((line, i) => (
          <li
            key={line}
            // 결과 얼굴처럼 기울어진 채 떨어져 "탁" 붙는다. 하나씩 늦게. 움직임을 줄인 기기에서는 바로 붙어 있다.
            style={{ animationDelay: `${i * 110}ms` }}
            className={[
              "sticker-box animate-pop relative max-w-[92%] rounded-[22px] border-[3px] border-ink bg-paper px-4 py-2.5 leading-[1.45] font-bold text-balance [--cut:3px]",
              // 꼬리: 잉크 테두리 두 변만 있는 네모를 돌려 옆구리 아래에 반쯤 걸친다(문항의 말풍선과 같은 방법).
              "before:absolute before:bottom-3 before:size-3.5 before:rotate-45 before:border-ink before:bg-paper before:content-['']",
              BUBBLE_SIDE[i % BUBBLE_SIDE.length],
            ].join(" ")}
          >
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[0.9375rem] leading-[1.5] font-bold text-balance">{spicy.defense}</p>
    </div>
  );
}
