import type { Metadata } from "next";
import { HubList } from "@/components/hub/HubList";
import { SeasonBanner } from "@/components/hub/SeasonBanner";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { getTests } from "@/lib/tests/catalog";
import { toHubItems } from "@/lib/tests/hub";

export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

export default function HomePage() {
  return (
    <main className="mx-auto min-h-[80dvh] max-w-md px-5 py-8 [word-break:keep-all]">
      <h1 className="text-4xl font-extrabold tracking-tight">{SITE_NAME}</h1>
      <p className="mt-2 mb-6 text-text-muted">궁금하면 눌러 봐. 재미로 보는 테스트 모음</p>
      <SeasonBanner />
      <HubList items={toHubItems(getTests())} />
    </main>
  );
}
