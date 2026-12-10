"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type MouseEvent } from "react";
import { HUB_PARAMS, hubHref } from "@/lib/tests/hub";

/**
 * 홈의 거르기 조건은 주소(`/?c=심리&q=…`)에 둔다. 머리막대(모든 화면)와 홈 목록이 같은 값을 본다.
 * 홈에서는 history.replaceState로 주소만 바꾸고(Next 라우터가 useSearchParams에 반영한다),
 * 다른 화면에서는 그 조건으로 홈에 간다.
 *
 * useSearchParams는 정적 화면에서 Suspense 안에 있어야 하므로, 각 부품은 주소를 읽기 전 모양(전체, 빈 검색)을
 * 대신 그려 두는 Suspense를 품고 있다.
 */
export function useHubFilter() {
  const onHome = usePathname() === "/";
  const params = useSearchParams();
  return {
    onHome,
    category: onHome ? params.get(HUB_PARAMS.category) || null : null,
    query: onHome ? (params.get(HUB_PARAMS.query) ?? "") : "",
  };
}

/** 새 탭으로 열기 등 브라우저 기본 동작에 맡길 클릭 */
const isModified = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/* ── 분류 탭 ─────────────────────────────────────── */

function TabLinks({
  categories,
  onHome,
  category,
  query,
}: {
  categories: readonly string[];
  onHome: boolean;
  category: string | null;
  query: string;
}) {
  return (
    <ul className="flex gap-0.5">
      {[null, ...categories].map((value) => {
        const href = hubHref(value, query);
        const current = onHome && category === value;
        return (
          <li key={value ?? ""} className="flex-none">
            <Link
              href={href}
              aria-current={current ? "true" : undefined}
              scroll={!onHome}
              onClick={(event) => {
                if (!onHome || isModified(event)) return;
                // 홈에서는 서버에 다시 묻지 않고 주소만 바꾼다.
                event.preventDefault();
                window.history.replaceState(null, "", href);
              }}
              className="group inline-flex min-h-11 items-center rounded-lg text-[15px] font-semibold whitespace-nowrap text-text-muted transition-colors duration-[120ms] hover:text-text-primary aria-[current]:text-text-primary"
            >
              <span className="inline-flex min-h-9 items-center rounded-lg px-[13px] group-aria-[current]:bg-surface">
                {value ?? "전체"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function LiveTabs({ categories }: { categories: readonly string[] }) {
  const filter = useHubFilter();
  return <TabLinks categories={categories} {...filter} />;
}

/** 머리막대의 분류 탭. 홈에서는 지금 고른 분류에 aria-current를 단다. */
export function CategoryTabs({ categories }: { categories: readonly string[] }) {
  const onHome = usePathname() === "/";
  return (
    <Suspense fallback={<TabLinks categories={categories} onHome={onHome} category={null} query="" />}>
      <LiveTabs categories={categories} />
    </Suspense>
  );
}

/* ── 검색 ───────────────────────────────────────── */

const SEARCH_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 fill-none stroke-current stroke-2 text-text-muted [stroke-linecap:round]"
  >
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

const SEARCH_INPUT = {
  /** 머리막대(PC, 목업 .search): 보조 면 바탕, 테두리 없음 */
  bar: "h-11 w-[220px] rounded-[10px] border border-transparent bg-surface pr-3.5 pl-[38px] text-[15px] font-medium text-text-primary placeholder:text-text-muted focus-visible:border-border-strong focus-visible:bg-bg",
  /** 홈 목록 위(모바일): 입력 칸(FIELD)과 같은 모양에 돋보기 자리 */
  field:
    "min-h-12 w-full rounded-xl border border-field-border bg-bg py-3 pr-3.5 pl-10 text-base font-normal text-text-primary placeholder:text-text-muted",
} as const;

type SearchVariant = keyof typeof SEARCH_INPUT;

function SearchForm({
  variant,
  value,
  onChange,
  onSubmit,
}: {
  variant: SearchVariant;
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: () => void;
}) {
  return (
    <form
      role="search"
      className="relative block"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {SEARCH_ICON}
      <input
        type="search"
        aria-label="테스트 찾기"
        placeholder="테스트 찾기"
        autoComplete="off"
        enterKeyHint="search"
        {...(onChange ? { value, onChange: (event) => onChange(event.target.value) } : { defaultValue: "" })}
        className={SEARCH_INPUT[variant]}
      />
    </form>
  );
}

function LiveSearch({ variant }: { variant: SearchVariant }) {
  const { onHome, category, query } = useHubFilter();
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [synced, setSynced] = useState(query);
  // 주소가 바뀌면(로고로 홈에 가기, 다른 검색 칸, 다른 화면으로 이동) 칸도 따라간다.
  if (query !== synced) {
    setSynced(query);
    setValue(query);
  }

  function change(next: string) {
    setValue(next);
    const href = hubHref(category, next);
    if (onHome) window.history.replaceState(null, "", href);
    else router.push(href);
  }

  return (
    <SearchForm
      variant={variant}
      value={value}
      onChange={change}
      onSubmit={() => {
        if (!onHome) router.push(hubHref(null, value));
      }}
    />
  );
}

/** 테스트 검색 칸. 홈에서는 목록을 바로 거르고, 다른 화면에서는 입력하면 홈으로 간다. */
export function SearchField({ variant }: { variant: SearchVariant }) {
  return (
    <Suspense fallback={<SearchForm variant={variant} />}>
      <LiveSearch variant={variant} />
    </Suspense>
  );
}
