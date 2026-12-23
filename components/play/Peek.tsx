"use client";

import { useEffect } from "react";
import { Face } from "@/components/Face";
import { COLORS, type ColorKey, type Face as FaceSpec } from "@/lib/content/types";
import { peekingFace } from "@/lib/face";

/** 마지막 답 뒤에 잠깐 뜨는 한 줄 */
export const PEEK_LINE = "다 봤다…";

/**
 * 마지막 답을 고른 뒤 결과로 넘어가기 전(1초 안)에 화면을 덮는 "다 봤다…". 얼굴이 곁눈질하며 고개를 까딱인다.
 * 아무 데나 누르거나 아무 키나 누르면 바로 결과로 간다. 움직임을 줄인 기기에서는 usePlay가 띄우지 않는다.
 */
export function Peek({ color, face, onSkip }: { color: ColorKey; face: FaceSpec; onSkip: () => void }) {
  useEffect(() => {
    window.addEventListener("keydown", onSkip);
    return () => window.removeEventListener("keydown", onSkip);
  }, [onSkip]);

  return (
    <div
      onClick={onSkip}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center px-[18px] pb-[10dvh]"
      style={{ backgroundColor: COLORS[color] }}
    >
      <Face face={peekingFace(face)} className="sticker animate-peek w-[min(180px,44vw,26dvh)]" />
      <p role="status" className="font-title animate-tak mt-5 text-[2.25rem]">
        {PEEK_LINE}
      </p>
    </div>
  );
}
