"use client";

import { Suspense, useRef, useState } from "react";
import { AdSlot } from "@/components/AdSlot";
import { TEST_LIST, TestRow } from "@/components/TestRow";
import { DetailPanel } from "@/components/hub/DetailPanel";
import { SearchField, useHubFilter } from "@/components/hub/filter";
import { SeasonBanner, useTreePhase } from "@/components/hub/SeasonBanner";
import { filterItems, TREE_ITEM, TREE_NOTICE, type HomeItem } from "@/lib/tests/hub";

/** 광고 앞에 놓는 항목 수(D25: 두 번째 항목 뒤) */
const BEFORE_AD = 2;
/** 마우스를 지나가기만 할 때 패널이 깜빡이지 않게 잠깐 기다린다(목업과 같다). */
const HOVER_DELAY = 120;
/** 상세 패널에서 트리 알림을 가리키는 값 */
const TREE = "tree";

/** 마우스를 올린 줄과 그 아래 줄의 선을 지운다(목업 `.row:hover::before`). 고른 줄은 PC에서만. */
const LIST_CLASS = `${TEST_LIST} [&>li:has(>a:hover)]:border-transparent [&>li:has(>a:hover)+li]:border-transparent lg:[&>li:has(>a[data-selected])]:border-transparent lg:[&>li:has(>a[data-selected])+li]:border-transparent`;

function Rows({
  list,
  selected,
  onPick,
  onHover,
}: {
  list: HomeItem[];
  selected: string | null;
  onPick: (id: string) => void;
  onHover: (id: string) => void;
}) {
  return (
    <ul className={LIST_CLASS}>
      {list.map((item) => (
        <li key={item.href}>
          <TestRow
            item={item}
            href={item.start}
            selected={item.href === selected}
            onFocus={() => onPick(item.href)}
            onMouseEnter={() => onHover(item.href)}
          />
        </li>
      ))}
    </ul>
  );
}

function HomeView({ items, category, query }: { items: HomeItem[]; category: string | null; query: string }) {
  const phase = useTreePhase();
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const filtering = category !== null || query.trim() !== "";
  const visible = filterItems(items, category, query);
  // 분류·검색으로 거를 때는 트리 알림과 광고를 빼고 결과만 보인다(목업).
  const showTree = phase !== "closed" && !filtering;
  const isShown = (id: string | null) => (id === TREE ? showTree : visible.some((item) => item.href === id));
  // 처음에는 첫 항목. 고른 항목이 걸러져 사라지면 남은 첫 항목. 아무것도 없으면 마지막으로 고른 것을 둔다.
  const shownId = isShown(picked) ? picked : (visible[0]?.href ?? (showTree ? TREE : picked));

  function pick(id: string) {
    clearTimeout(timer.current);
    setPicked(id);
  }
  function hover(id: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPicked(id), HOVER_DELAY);
  }

  const rows = (list: HomeItem[]) => <Rows list={list} selected={shownId} onPick={pick} onHover={hover} />;

  const shownItem = items.find((item) => item.href === shownId);
  const tree = shownId === TREE && phase !== "closed" ? TREE_NOTICE[phase] : null;

  return (
    <div className="mx-auto max-w-[1160px] px-5 pt-4 pb-[72px] lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8 lg:px-7 lg:pt-7 min-[1200px]:grid-cols-[minmax(0,1fr)_340px] min-[1200px]:gap-12 min-[1200px]:px-8">
      <div onMouseLeave={() => clearTimeout(timer.current)}>
        {items.length > 0 && (
          // 모바일은 머리막대에 검색 칸이 없어서 목록 위에 둔다.
          <div className="mb-3 lg:hidden">
            <SearchField variant="field" />
          </div>
        )}
        {showTree && (
          <SeasonBanner
            phase={phase}
            selected={shownId === TREE}
            onPick={() => pick(TREE)}
            onHover={() => hover(TREE)}
          />
        )}
        {items.length === 0 ? (
          // 트리만 열린 기간(오픈 일정은 lib/launch.ts)
          <p className="px-2 py-8 text-base leading-relaxed font-semibold text-text-muted lg:px-3">
            다른 테스트는 준비하고 있어요. 새해에 하나씩 열 거예요.
          </p>
        ) : filtering ? (
          visible.length > 0 && rows(visible)
        ) : (
          <>
            {rows(visible.slice(0, BEFORE_AD))}
            {visible.length > BEFORE_AD && (
              <>
                {/* 항목 "사이"에만 둔다. 광고가 없을 때도 줄 사이 선이 이어지게 다음 목록이 선을 긋는다. */}
                <AdSlot />
                <div className="border-t border-border">{rows(visible.slice(BEFORE_AD))}</div>
              </>
            )}
          </>
        )}
        <div role="status">
          {items.length > 0 && visible.length === 0 && (
            <p className="px-2 py-8 text-base font-semibold text-text-muted lg:px-3">
              {query.trim() ? `‘${query.trim()}’에 맞는 테스트가 없어요` : "이 분류엔 아직 테스트가 없어요"}
            </p>
          )}
        </div>
      </div>

      {(shownItem || tree) && (
        <aside
          aria-label="고른 테스트 자세히 보기"
          className="sticky top-[88px] hidden max-h-[calc(100dvh-104px)] overflow-auto rounded-[18px] border border-border bg-bg p-6 lg:block"
        >
          {tree ? (
            <DetailPanel
              key={TREE}
              emoji={TREE_ITEM.emoji}
              color={TREE_ITEM.color}
              category={TREE_ITEM.category}
              title={TREE_ITEM.title}
              subtitle={tree.subtitle}
              detail={tree.detail}
              start={{ href: TREE_ITEM.href, label: tree.action }}
              external
            />
          ) : (
            shownItem && (
              <DetailPanel
                key={shownItem.href}
                emoji={shownItem.emoji}
                color={shownItem.color}
                category={shownItem.category}
                title={shownItem.title}
                subtitle={shownItem.subtitle}
                detail={shownItem.detail}
                start={{ href: shownItem.start, label: shownItem.detail.start }}
              />
            )
          )}
        </aside>
      )}
    </div>
  );
}

function LiveHome({ items }: { items: HomeItem[] }) {
  const { category, query } = useHubFilter();
  return <HomeView items={items} category={category} query={query} />;
}

/**
 * 홈 목록(목업 `#home`). 줄 목록 + PC(1024px 이상) 오른쪽 상세 패널.
 * 줄을 누르면 바로 시작한다(테스트는 진행 화면, 운세·밸런스게임·트리는 첫 화면).
 * 거르기 조건은 주소에 있다(components/hub/filter.tsx). 주소를 읽기 전에는 전체 목록을 그린다.
 */
export function HubList({ items }: { items: HomeItem[] }) {
  return (
    <Suspense fallback={<HomeView items={items} category={null} query="" />}>
      <LiveHome items={items} />
    </Suspense>
  );
}
