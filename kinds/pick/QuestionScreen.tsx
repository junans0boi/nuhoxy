"use client";

import { useEffect, useRef } from "react";
import { ChoiceButton, CHOICE_KEY } from "@/components/play/Choice";
import { LateNotice } from "@/components/play/LateNotice";
import { PlayFrame } from "@/components/play/PlayFrame";
import { QuestionSheet } from "@/components/play/QuestionSheet";
import { COLUMN } from "@/components/ui";
import type { Side } from "@/lib/pick/code";
import { goBack, type PickData } from "./state";
import { keepQuotes } from "@/lib/design/text";

/** 한 문항의 틀. 내 답 고르기와 친구 답 맞히기가 같이 쓴다. */
export function QuestionScreen({
  item,
  index,
  lead,
  title,
  note,
  onChoose,
  children,
}: {
  item: PickData;
  index: number;
  /** 제목 위의 짧은 글. 보통 누구의 답을 고르는지 */
  lead?: React.ReactNode;
  title: string;
  /** 제목 아래 한 줄 */
  note?: string;
  /** 고를 것이 있을 때. PC에서 질문이나 보기에 포커스가 있으면 숫자 키 1, 2로도 고른다. */
  onChoose?: (side: Side, timeStamp: number) => void;
  children: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const place = `${index} ${title}`;

  // 처음 열렸을 때, 문항이 바뀌거나 채점이 나왔을 때 화면 읽기 프로그램과 키보드가 제목부터 시작하게 한다.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [place]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!onChoose || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (!(event.target as Element).closest("h1, [data-choices]")) return;
    if (event.key === "1" || event.key === "2") onChoose(event.key === "1" ? 0 : 1, event.timeStamp);
  }

  return (
    <PlayFrame slug={item.slug} index={index} total={item.questions.length} onBack={() => goBack(index)}>
      <div onKeyDown={onKeyDown}>
        <QuestionSheet>
          <h1 ref={heading} tabIndex={-1} className="min-h-[5rem]">
            {lead}
            <span className={`font-title block text-[1.75rem] leading-[1.3] ${lead ? "mt-3" : ""}`}>{keepQuotes(title)}</span>
            {note && <span className="mt-1.5 block text-lg leading-[1.4] font-bold">{keepQuotes(note)}</span>}
          </h1>
        </QuestionSheet>
        {children}
      </div>
    </PlayFrame>
  );
}

/** 누구의 답을 고르는 중인지 알리는 글. 친구 답과 내 답을 번갈아 고르므로 형광펜으로 눈에 띄게 한다. */
export const Turn = ({ children }: { children: string }) => (
  <span className="highlight text-[1.0625rem] leading-[1.5] font-extrabold tracking-[-0.02em]">{children}</span>
);

/**
 * 둘 중 하나. 친구 답을 맞히는 보기는 A, B가 붙은 큰 칸을 위아래로 놓는다.
 * 내 답을 고르는 보기(own)는 종이 안에 A, B 없이 나란히 놓아, 바로 다음 문제로 착각해 누르지 않게 한다.
 * @param own 채점 뒤 이어서 내 답을 고르는 중. 좁거나 글자가 크면 위아래로 놓인다.
 */
export function TwoChoices({
  question,
  selected,
  onChoose,
  own = false,
}: {
  question: { a: string; b: string };
  selected: number | undefined;
  onChoose: (side: Side, timeStamp: number) => void;
  own?: boolean;
}) {
  const sides = [question.a, question.b] as const;
  if (!own) {
    return (
      <div data-choices className="mt-5 flex flex-col gap-3">
        {sides.map((text, side) => (
          <ChoiceButton key={text} at={side} size="big" selected={selected === side} onChoose={(timeStamp) => onChoose(side as Side, timeStamp)}>
            {text}
          </ChoiceButton>
        ))}
      </div>
    );
  }
  return (
    <div data-choices className="flex flex-wrap gap-3">
      {sides.map((text, side) => (
        <button
          key={text}
          type="button"
          aria-pressed={selected === side}
          onClick={(event) => onChoose(side as Side, event.timeStamp)}
          className={`min-h-16 flex-1 basis-[8rem] rounded-[14px] px-3 py-2.5 text-center text-[1.0625rem] leading-[1.35] font-bold tracking-[-0.02em] ${CHOICE_KEY}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** 쿼리를 읽기 전의 첫 그림. 종이가 문항 화면과 같은 자리에 놓인다. */
export function Waiting({ title }: { title: string }) {
  return (
    <main className="min-h-dvh pt-[75px] pb-8">
      <div className={COLUMN}>
        <QuestionSheet>
          <h1 className="font-title min-h-[5rem] text-[1.75rem] leading-[1.3]">{title}</h1>
        </QuestionSheet>
      </div>
      <LateNotice className="mt-6" />
    </main>
  );
}
