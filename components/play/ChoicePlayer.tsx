"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { Face } from "@/components/Face";
import { PlayFrame } from "@/components/play/PlayFrame";
import type { PlayState } from "@/components/play/usePlay";
import type { ColorKey, Face as FaceSpec } from "@/lib/content/types";

/** 한 화면에 한 문항, 보기를 누르면 바로 다음. level과 type이 같이 쓴다. 상태는 usePlay가 갖는다. */
export function ChoicePlayer({
  slug,
  color,
  face,
  questions,
  play,
}: {
  slug: string;
  color: ColorKey;
  face: FaceSpec;
  questions: readonly { text: string; choices: readonly { text: string }[] }[];
  play: PlayState;
}) {
  const { index, total, selected, choose, back } = play;
  const question = questions[index];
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

  return (
    <PlayFrame slug={slug} color={color} index={index} total={total} onBack={back}>
      <Face face={face} className="mx-auto mt-4 w-[clamp(104px,20dvh,170px)]" />
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-title mt-3 mb-5 flex min-h-[2.4em] items-center justify-center text-center text-[1.75rem]"
      >
        {question.text}
      </h1>
      <ol className="flex flex-col gap-2.5">
        {question.choices.map((choice, i) => (
          // 문항이 바뀌면 버튼을 새로 만들어 앞 문항의 눌린 모양이 남지 않게 한다.
          <li key={`${index}-${i}`}>
            <button
              type="button"
              aria-pressed={selected === i}
              onClick={(event) => choose(i, event.timeStamp)}
              className="flex min-h-[62px] w-full items-center rounded-[18px] bg-paper px-[18px] py-3 text-left text-[1.0625rem] leading-[1.35] font-bold transition-transform duration-100 active:scale-[0.98] aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {choice.text}
            </button>
          </li>
        ))}
      </ol>
    </PlayFrame>
  );
}
