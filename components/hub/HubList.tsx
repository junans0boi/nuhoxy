"use client";

import Link from "next/link";
import { useState } from "react";
import { AdSlot } from "@/components/AdSlot";
import { EmojiTile } from "@/components/EmojiTile";
import { FIELD } from "@/components/ui";
import { filterItems, type HubItem } from "@/lib/tests/hub";

/** 광고 앞에 놓는 항목 수 */
const BEFORE_AD = 2;

function Items({ items }: { items: HubItem[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="flex items-center gap-4 rounded-2xl border border-border bg-bg p-4 transition-colors duration-[120ms] hover:bg-surface">
            <EmojiTile emoji={item.emoji} color={item.color} />
            <span className="min-w-0">
              <span className="block text-xs font-bold text-text-muted">
                {item.category}
              </span>
              <span className="mt-1 block leading-snug font-extrabold">{item.title}</span>
              {item.subtitle && <span className="mt-1 block text-sm text-text-muted">{item.subtitle}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 카테고리 필터, 검색, 목록. 목록 사이에 광고 하나(D25). */
export function HubList({ items }: { items: HubItem[] }) {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const categories = [...new Set(items.map((item) => item.category))];
  const visible = filterItems(items, category, query);
  const rest = visible.slice(BEFORE_AD);

  return (
    <section aria-label="콘텐츠 목록" className="mt-6">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="테스트 검색"
        aria-label="테스트 검색"
        className={FIELD}
      />
      <div role="group" aria-label="카테고리" className="mt-3 flex flex-wrap gap-2">
        {[null, ...categories].map((value) => (
          <button
            key={value ?? ""}
            type="button"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
            className="min-h-11 rounded-full border border-border px-4 text-sm font-bold text-text-muted transition-colors duration-[120ms] hover:text-text-primary aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg"
          >
            {value ?? "전체"}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {visible.length === 0 ? (
          <p role="status" className="py-12 text-center text-text-muted">
            찾는 게 없어요. 다른 말로 검색해 볼래요?
          </p>
        ) : (
          <Items items={visible.slice(0, BEFORE_AD)} />
        )}
        {/* 항목 "사이"에만 둔다. */}
        {rest.length > 0 && (
          <>
            <AdSlot />
            {/* 광고가 없을 때도 목록 간격이 같게 */}
            <div className="mt-3">
              <Items items={rest} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
