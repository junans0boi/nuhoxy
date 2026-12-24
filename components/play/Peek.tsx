"use client";

import { useEffect } from "react";
import { Stamp } from "@/components/case/Stamp";
import { SHEET } from "@/components/ui";

/** 마지막 답 뒤에 잠깐 뜨는 한 줄 */
export const PEEK_LINE = "다 봤다…";

/** 종이에 적힌 답을 흉내 낸 줄의 길이 */
const LINES = ["w-2/5", "w-full", "w-11/12", "w-full", "w-3/5"];

/**
 * 마지막 답을 고른 뒤 결과로 넘어가기 전(1초 안)에 화면을 덮는 "다 봤다…". 답을 적은 종이에 도장이 쾅 찍힌다.
 * 아무 데나 누르거나 아무 키나 누르면 바로 결과로 간다. 움직임을 줄인 기기에서는 usePlay가 띄우지 않는다.
 */
export function Peek({ onSkip }: { onSkip: () => void }) {
  useEffect(() => {
    window.addEventListener("keydown", onSkip);
    return () => window.removeEventListener("keydown", onSkip);
  }, [onSkip]);

  return (
    <div onClick={onSkip} className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-desk px-4 pb-[10dvh]">
      <div aria-hidden="true" className={`${SHEET} relative w-[min(264px,72vw)] px-6 py-8`}>
        <div className="flex flex-col gap-4">
          {LINES.map((width, i) => (
            <span key={i} className={`h-2.5 rounded-full bg-soft ${width}`} />
          ))}
        </div>
        <span className="absolute inset-0 flex items-center justify-center">
          <Stamp className="animate-pop bg-paper/85 px-4! text-[min(2.25rem,12vw)]!">판정 완료</Stamp>
        </span>
      </div>
      <p role="status" className="font-title mt-7 text-[2rem]">
        {PEEK_LINE}
      </p>
    </div>
  );
}
