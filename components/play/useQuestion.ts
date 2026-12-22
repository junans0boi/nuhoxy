"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { PlayState } from "@/components/play/usePlay";

/** 보기 한 칸. 바탕색은 쓰는 쪽이 정한다. */
export const CHOICE =
  "flex min-h-[62px] w-full items-center rounded-[18px] px-[18px] py-3 text-left text-[1.0625rem] leading-[1.35] font-bold";

/** 문항 화면이 함께 쓰는 키보드와 포커스. 돌려주는 ref를 질문 제목(tabIndex -1)에 단다. */
export function useQuestion({ index, choose }: Pick<PlayState, "index" | "choose">) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(index);

  // 문항이 바뀌면 화면 읽기 프로그램과 키보드 사용자가 새 질문부터 보게 한다.
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  // PC에서는 숫자 키로도 고른다.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const number = Number(event.key);
    if (Number.isInteger(number) && number >= 1) choose(number - 1, event.timeStamp);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return heading;
}
