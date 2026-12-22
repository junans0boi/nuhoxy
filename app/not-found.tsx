import type { Metadata } from "next";
import Link from "next/link";
import { Face } from "@/components/Face";
import { SiteFrame } from "@/components/SiteFrame";
import { buttonClass, COLUMN } from "@/components/ui";

export const metadata: Metadata = { title: "없는 페이지" };

/** 잘못됐거나 사라진 링크로 들어온 사람을 홈으로 안내한다. */
export default function NotFound() {
  return (
    <SiteFrame>
      <div className={`${COLUMN} py-12 text-center`}>
        <Face face={{ shape: "ghost", color: "sky", eyes: "side", mouth: "wavy", extras: ["sweat"] }} className="mx-auto w-[176px]" />
        <h1 className="font-title mt-4 text-[2rem]">여기는 아무것도 없어요</h1>
        <p className="mt-3 mb-8 leading-[1.7]">주소가 잘못됐거나, 아직 열리지 않은 페이지예요.</p>
        <Link href="/" className={buttonClass("ink")}>
          다른 테스트 보러 가기
        </Link>
      </div>
    </SiteFrame>
  );
}
