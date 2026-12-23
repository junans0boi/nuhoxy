import type { Metadata } from "next";
import { Face } from "@/components/Face";
import { HomeBanner } from "@/components/HomeBanner";
import { ItemBoard } from "@/components/ItemBoard";
import { NextUp } from "@/components/NextUp";
import { SiteFrame } from "@/components/SiteFrame";
import { VisitorCount } from "@/components/VisitorCount";
import { COLUMN } from "@/components/ui";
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
      <HomeBanner />
      {items.length > 0 ? (
        <ItemBoard items={items} />
      ) : (
        <div className={`${COLUMN} py-12 text-center`}>
          <Face face={{ shape: "egg", color: "yellow", eyes: "sleepy", mouth: "flat", extras: ["zzz"] }} className="mx-auto w-[176px]" />
          <p className="font-title mt-4 text-[2rem]">아직 준비 중이에요</p>
          <p className="mt-3 leading-[1.7]">첫 테스트가 곧 여기에 올라와요.</p>
        </div>
      )}
      <NextUp />
      <VisitorCount />
    </SiteFrame>
  );
}
