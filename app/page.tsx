import type { Metadata } from "next";
import Link from "next/link";
import { HomeBanner } from "@/components/HomeBanner";
import { ItemBoard } from "@/components/ItemBoard";
import { NextUp } from "@/components/NextUp";
import { SiteFrame } from "@/components/SiteFrame";
import { VisitorCount } from "@/components/VisitorCount";
import { buttonClass, COLUMN, SHEET } from "@/components/ui";
import { getItems } from "@/lib/content/registry";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

/** 휴대폰은 한 줄로 이어지고, PC는 왼쪽 본문과 오른쪽 옆 칸(곧 열리는 사건, 제보)이다. */
export default function HomePage() {
  const items = getItems();
  return (
    <SiteFrame>
      {/* 이름이 머리막대에 있으므로 제목은 화면 읽기 프로그램에만 */}
      <h1 className="sr-only">{SITE_NAME} 테스트 목록</h1>
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 pt-1 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-8 lg:px-4 lg:pt-2">
        <div className="min-w-0">
          <HomeBanner />
          {items.length > 0 ? (
            <ItemBoard items={items} />
          ) : (
            <div className={`${COLUMN} py-12 text-center`}>
              <p className="font-title text-[1.75rem]">아직 준비 중이에요</p>
              <p className="mt-3 leading-[1.7]">첫 테스트가 곧 여기에 올라와요.</p>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-8 px-4 pt-8 lg:px-0 lg:pt-0">
          <NextUp />
          <section aria-labelledby="suggest-title" className={`${SHEET} p-4 pb-5`}>
            <h2 id="suggest-title" className="font-title text-[1.25rem]">
              이런 테스트 만들어 줘
            </h2>
            <p className="mt-1.5 mb-4 text-[0.9375rem] leading-[1.5] text-balance text-muted">적어 주면 읽어 보고 진짜 만들어요. 이름은 안 받아요.</p>
            <Link href="/feedback" className={buttonClass("key")}>
              의견 보내기
            </Link>
          </section>
        </div>
      </div>
      <VisitorCount />
    </SiteFrame>
  );
}
