"use client";

import { useEffect, useRef } from "react";
import type { PlayState } from "@/components/play/usePlay";

/** 보기 한 칸. 잉크 테두리를 둘러 누르는 물건처럼 보이게 한다. 바탕색은 쓰는 쪽이 정한다. */
export const CHOICE =
  "flex min-h-[62px] w-full items-center rounded-[18px] border-[3px] border-ink px-[18px] py-3 text-left text-[1.0625rem] leading-[1.35] font-bold";

/**
 * 누르는 보기의 반응. 누르는 동안 살짝 눌리고, 고르면 잉크로 채워지며 흰 칼선을 두르고 살짝 기울어 커진다.
 * 다음 문항으로 넘어가기 전(usePlay의 SELECT_DELAY) 안에 보인다. 읽는 글이라 기울기는 ±3° 안이다.
 */
export const PICKED =
  "transition-[scale,rotate,background-color] duration-100 active:scale-[0.98] aria-pressed:-rotate-[1.5deg] aria-pressed:scale-[1.02] aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:sticker-box";

/**
 * 문항 화면이 함께 쓰는 키보드와 포커스. heading은 질문 제목(tabIndex -1)에, onKeyDown은 질문과 보기를 감싼 칸에 단다.
 * 숫자 키는 포커스가 그 칸 안에 있을 때만 듣는다. "나가기"에 있거나 음성 입력을 쓸 때 답이 골라지지 않게 한다.
 */
export function useQuestion({ index, choose }: Pick<PlayState, "index" | "choose">) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef<number | null>(null);

  // 문항이 바뀌면 화면 읽기 프로그램과 키보드 사용자가 새 질문부터 보게 한다. "시작하기"로 들어온 첫 문항도 같다.
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const number = Number(event.key);
    if (Number.isInteger(number) && number >= 1) choose(number - 1, event.timeStamp);
  }

  return { heading, onKeyDown };
}
