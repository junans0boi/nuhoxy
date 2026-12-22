"use client";

import { Face } from "@/components/Face";
import { SiteFrame } from "@/components/SiteFrame";
import { buttonClass, COLUMN } from "@/components/ui";

/** 화면을 그리다 멈췄을 때. 내용에 생일이나 고른 답이 섞일 수 있어 오류를 어디에도 보내지 않는다. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <SiteFrame>
      <div className={`${COLUMN} py-12 text-center`}>
        <Face face={{ shape: "egg", color: "yellow", eyes: "cross", mouth: "wavy", extras: ["sweat"] }} className="mx-auto w-[176px]" />
        <h1 className="font-title mt-4 text-[2rem]">화면이 멈췄어요</h1>
        <p className="mt-3 mb-8 leading-[1.7]">잠깐 문제가 생겼어요. 다시 열면 대개 돌아와요.</p>
        <div className="flex flex-col gap-2.5">
          <button type="button" onClick={retry} className={buttonClass("ink")}>
            다시 열기
          </button>
          {/* 멈춘 상태가 남지 않게 문서를 새로 연다. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={buttonClass("soft")}>
            홈으로 가기
          </a>
        </div>
      </div>
    </SiteFrame>
  );
}
