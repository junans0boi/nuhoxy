"use client";

import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { buttonClass } from "@/components/ui";
import type { TopicKey } from "@/lib/content/topics";

/** 휴대폰에서 처음에 보이는 카드 수. 넓은 화면은 두 열이라 모두 보인다. */
const FIRST = 6;

interface Tab {
  key: TopicKey;
  name: string;
  /** 점 색 */
  band: string;
  count: number;
}

interface Card {
  slug: string;
  topic: TopicKey;
  /** 서버에서 그린 카드 */
  card: ReactNode;
}

const TAB =
  "inline-flex min-h-12 flex-none items-center gap-1.5 rounded-t-xl border-2 border-b-0 px-3.5 text-[0.9375rem] font-bold whitespace-nowrap focus-visible:-outline-offset-4";

/**
 * 색인 탭과 그 아래 서랍. 탭은 왼쪽, 오른쪽, Home, End로 옮기고 옮기면 바로 골라진다.
 * 휴대폰에서 접어 두는 것은 CSS로 해서 첫 그림부터 자리가 같다. 스크립트가 없으면 탭과 버튼을 빼고 모두 보인다.
 */
export function CaseTabs({ tabs, cards }: { tabs: readonly Tab[]; cards: readonly Card[] }) {
  const [picked, setPicked] = useState<TopicKey | null>(null);
  const [open, setOpen] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const list = useRef<HTMLUListElement>(null);

  const all: { key: TopicKey | null; name: string; band?: string; count: number }[] = [{ key: null, name: "전체", count: cards.length }, ...tabs];
  const current = all.findIndex((tab) => tab.key === picked);
  const shown = cards.filter((card) => picked === null || card.topic === picked).map((card) => card.slug);
  const folded = open ? 0 : Math.max(0, shown.length - FIRST);

  function pick(i: number) {
    setPicked(all[i].key);
    buttons.current[i]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function onKeyDown(event: KeyboardEvent) {
    const to = {
      ArrowRight: (current + 1) % all.length,
      ArrowLeft: (current - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    pick(to);
    buttons.current[to]?.focus({ preventScroll: true });
  }

  /** 버튼이 사라지므로 새로 나온 첫 카드로 포커스를 옮긴다. */
  function unfold() {
    const next = shown[FIRST];
    setOpen(true);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-case="${next}"] a`)?.focus({ preventScroll: true }));
  }

  return (
    <>
      <noscript>
        <style>{"[data-case]{display:list-item!important}[data-needs-script]{display:none!important}"}</style>
      </noscript>
      <div
        role="tablist"
        aria-label="주제"
        data-needs-script
        onKeyDown={onKeyDown}
        className="flex scroll-px-4 gap-1 overflow-x-auto overscroll-x-contain px-4 shadow-[inset_0_-2px_0_var(--ink)] [scrollbar-width:none] lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {all.map(({ key, name, band, count }, i) => (
          <button
            key={name}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`case-tab-${key ?? "all"}`}
            aria-selected={i === current}
            aria-controls="case-panel"
            aria-label={`${name} ${count}건`}
            tabIndex={i === current ? 0 : -1}
            onClick={() => pick(i)}
            className={`${TAB} ${i === current ? "border-ink bg-paper" : "mb-0.5 border-transparent bg-soft text-muted hover:text-ink"}`}
          >
            {band && <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: band }} />}
            {name}
            <span className="text-xs font-extrabold tabular-nums">{count}</span>
          </button>
        ))}
      </div>
      <div id="case-panel" role="tabpanel" aria-labelledby={`case-tab-${picked ?? "all"}`} className="bg-paper px-4 pt-4 pb-5 lg:rounded-b-[18px]">
        <ul ref={list} className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
          {cards.map(({ slug, card }) => {
            const at = shown.indexOf(slug);
            return (
              <li key={slug} data-case={slug} className={at < 0 ? "hidden" : at >= FIRST && !open ? "max-md:hidden" : undefined}>
                {card}
              </li>
            );
          })}
        </ul>
        {folded > 0 && (
          <button type="button" data-needs-script onClick={unfold} className={`${buttonClass("key")} mt-3.5 md:hidden`}>
            나머지 {folded}건 더 보기
          </button>
        )}
      </div>
    </>
  );
}
