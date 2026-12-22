"use client";

import { useEffect, useRef } from "react";
import { Face } from "@/components/Face";
import { LateNotice } from "@/components/play/LateNotice";
import { PlayFrame } from "@/components/play/PlayFrame";
import { COLUMN } from "@/components/ui";
import { COLORS, type ColorKey, type Face as FaceSpec } from "@/lib/content/types";
import type { Side } from "@/lib/pick/code";
import { goBack, type PickData } from "./state";

const FACE = "mx-auto mt-4 w-[clamp(96px,18dvh,150px)]";

/** 한 문항의 틀. 내 답 고르기와 친구 답 맞히기가 같이 쓴다. */
export function QuestionScreen({
  item,
  index,
  lead,
  title,
  note,
  face = item.face,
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
  face?: FaceSpec;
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
    <PlayFrame slug={item.slug} color={item.color} index={index} total={item.questions.length} onBack={() => goBack(index)}>
      <div onKeyDown={onKeyDown}>
        <Face face={face} className={FACE} />
        <h1 ref={heading} tabIndex={-1} className="mt-3 mb-5 text-center">
          {lead}
          <span className="font-title mt-2 block text-[1.75rem]">{title}</span>
          {note && <span className="mt-1.5 block text-lg leading-[1.4] font-bold text-balance">{note}</span>}
        </h1>
        {children}
      </div>
    </PlayFrame>
  );
}

/** 누구의 답을 고르는 중인지 알리는 표시. 친구 답과 내 답을 번갈아 고르므로 눈에 띄어야 한다. */
export const Turn = ({ children }: { children: string }) => (
  <span className="inline-block rounded-full bg-ink px-4 py-1.5 text-base leading-[1.4] font-extrabold text-paper">{children}</span>
);

/** 둘 중 하나 */
export function TwoChoices({
  question,
  selected,
  onChoose,
}: {
  question: { a: string; b: string };
  selected: number | undefined;
  onChoose: (side: Side, timeStamp: number) => void;
}) {
  return (
    <div data-choices className="flex flex-col gap-2.5">
      {([question.a, question.b] as const).map((text, side) => (
        <button
          key={text}
          type="button"
          aria-pressed={selected === side}
          onClick={(event) => onChoose(side as Side, event.timeStamp)}
          className="flex min-h-[68px] w-full items-center justify-center rounded-[18px] bg-paper px-[18px] py-3 text-center text-[1.1875rem] leading-[1.35] font-bold transition-transform duration-100 active:scale-[0.98] aria-pressed:bg-ink aria-pressed:text-paper"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** 쿼리를 읽기 전의 첫 그림. 문항 화면과 얼굴 자리가 같다. */
export function Waiting({ title, color, face }: { title: string; color: ColorKey; face: FaceSpec }) {
  return (
    <main className="min-h-dvh pt-[59px] pb-8" style={{ backgroundColor: COLORS[color] }}>
      <div className={COLUMN}>
        <Face face={face} className={FACE} />
        <h1 className="font-title mt-3 text-center text-[1.75rem]">{title}</h1>
      </div>
      <LateNotice className="mt-6" />
    </main>
  );
}
