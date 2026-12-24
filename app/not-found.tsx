import type { Metadata } from "next";
import Link from "next/link";
import { Stamp } from "@/components/case/Stamp";
import { MoreItems } from "@/components/MoreItems";
import { SiteFrame } from "@/components/SiteFrame";
import { buttonClass, COLUMN, SHEET } from "@/components/ui";

export const metadata: Metadata = { title: "없는 페이지" };

/** 잘못됐거나 사라진 링크로 들어온 사람을 다른 콘텐츠로 이어 준다. */
export default function NotFound() {
  return (
    <SiteFrame>
      <div className={`${COLUMN} pt-4 lg:pt-8`}>
        <div className={`${SHEET} px-4 pt-9 pb-5 text-center sm:px-6`}>
          <Stamp>기록 없음</Stamp>
          <h1 className="font-title mt-5 text-[1.75rem]">여기는 아무것도 없어요</h1>
          <p className="mt-3 mb-8 leading-[1.7]">주소가 잘못됐거나, 아직 열리지 않은 페이지예요.</p>
          <Link href="/" className={buttonClass("ink")}>
            홈으로 가기
          </Link>
        </div>
      </div>
      <MoreItems />
    </SiteFrame>
  );
}
