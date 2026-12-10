import Link from "next/link";
import { HeaderFrame } from "@/components/hub/HeaderFrame";
import { CategoryTabs, SearchField } from "@/components/hub/filter";
import { isLaunched } from "@/lib/launch";
import { SITE_NAME } from "@/lib/site";
import { getTests } from "@/lib/tests/catalog";
import { EXTRA_ITEMS, hubCategories, toHubItems } from "@/lib/tests/hub";

/**
 * 모든 화면 위에 붙는 머리막대(목업 `.top`): 로고, 분류 탭, 검색.
 * PC(1024px 이상)는 64px 한 줄. 모바일은 로고 아래에 탭이 가로로 스크롤되고,
 * 검색은 홈 목록 위의 칸이 맡는다. 열린 콘텐츠가 없으면 탭과 검색을 그리지 않는다.
 */
export function SiteHeader() {
  const categories = hubCategories(
    toHubItems(
      getTests(),
      EXTRA_ITEMS.filter((item) => isLaunched(item.key)),
    ),
  );

  return (
    <HeaderFrame>
      <header className="sticky top-0 z-10 border-b border-border bg-bg/96">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center px-5 pt-3.5 lg:h-16 lg:flex-nowrap lg:gap-[18px] lg:px-7 lg:pt-0 min-[1200px]:gap-7 min-[1200px]:px-8">
          <Link
            href="/"
            className="flex-1 rounded pb-2 text-[21px] leading-none font-extrabold tracking-[-0.04em] lg:flex-none lg:pb-0"
          >
            {SITE_NAME}
          </Link>
          {categories.length > 0 && (
            <>
              <nav
                aria-label="분류"
                className="order-3 -mx-5 flex-[0_0_calc(100%+40px)] overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:order-none lg:mx-0 lg:flex-1 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
              >
                <CategoryTabs categories={categories} />
              </nav>
              <div className="hidden lg:block">
                <SearchField variant="bar" />
              </div>
            </>
          )}
        </div>
      </header>
    </HeaderFrame>
  );
}
