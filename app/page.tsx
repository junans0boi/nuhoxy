import type { Metadata } from "next";
import { HubList } from "@/components/hub/HubList";
import { SeasonBanner } from "@/components/hub/SeasonBanner";
import { isLaunched } from "@/lib/launch";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { getTests } from "@/lib/tests/catalog";
import { EXTRA_ITEMS, toHubItems } from "@/lib/tests/hub";

export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

export default function HomePage() {
  const items = toHubItems(
    getTests(),
    EXTRA_ITEMS.filter((item) => isLaunched(item.key)),
  );

  return (
    <main className="mx-auto min-h-[80dvh] max-w-md px-5 py-8 [word-break:keep-all]">
      <h1 className="text-4xl font-extrabold tracking-tight">{SITE_NAME}</h1>
      <p className="mt-2 mb-6 text-text-muted">궁금하면 눌러 봐. 재미로 보는 테스트 모음</p>
      <SeasonBanner />
      {items.length > 0 ? (
        <HubList items={items} />
      ) : (
        // 트리만 열린 기간(오픈 일정은 lib/launch.ts)
        <p className="mt-6 rounded-2xl border border-border bg-surface p-5 text-center leading-7 text-text-muted">
          다른 테스트는 준비하고 있어요.
          <br />
          새해에 하나씩 열 거예요.
        </p>
      )}
    </main>
  );
}
