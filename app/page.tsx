import type { Metadata } from "next";
import { HubList } from "@/components/hub/HubList";
import { isLaunched } from "@/lib/launch";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { getTests } from "@/lib/tests/catalog";
import { EXTRA_ITEMS, toHomeItems } from "@/lib/tests/hub";

export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

export default function HomePage() {
  const items = toHomeItems(
    getTests(),
    EXTRA_ITEMS.filter((item) => isLaunched(item.key)),
  );

  return (
    <main className="min-h-[80dvh] [word-break:keep-all]">
      {/* 로고가 머리막대에 있으므로 제목은 화면 읽기 프로그램에만 */}
      <h1 className="sr-only">{SITE_NAME} 테스트 모음</h1>
      <HubList items={items} />
    </main>
  );
}
