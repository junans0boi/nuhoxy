import type { Metadata } from "next";
import { ItemBoard } from "@/components/ItemBoard";
import { SiteFrame } from "@/components/SiteFrame";
import { getItems } from "@/lib/content/registry";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

export default function HomePage() {
  const items = getItems();
  return (
    <SiteFrame>
      {/* 이름이 머리막대에 있으므로 제목은 화면 읽기 프로그램에만 */}
      <h1 className="sr-only">{SITE_NAME} 테스트 목록</h1>
      {items.length > 0 ? (
        <ItemBoard items={items} wideFirst />
      ) : (
        <p className="px-[18px] py-24 text-center font-bold">곧 첫 테스트가 올라와요.</p>
      )}
    </SiteFrame>
  );
}
