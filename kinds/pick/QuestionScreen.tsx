"use client";

import { useEffect, useRef } from "react";
import { Face } from "@/components/Face";
import { LateNotice } from "@/components/play/LateNotice";
import { PlayFrame } from "@/components/play/PlayFrame";
import { COLUMN } from "@/components/ui";
import { COLORS, type ColorKey, type Face as FaceSpec } from "@/lib/content/types";
import type { Side } from "@/lib/pick/code";
import { goBack, type PickData } from "./state";
import { keepQuotes } from "@/lib/design/text";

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
          <span className="font-title mt-2 block text-[1.75rem]">{keepQuotes(title)}</span>
          {note && <span className="mt-1.5 block text-lg leading-[1.4] font-bold text-balance">{keepQuotes(note)}</span>}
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

/**
 * 둘 중 하나. 친구 답을 맞히는 보기는 색 바탕 위의 흰 칸을 위아래로 놓는다.
 * 내 답을 고르는 보기(tone)는 흰 종이 안에 콘텐츠 색 칸을 나란히 놓아, 바로 다음 문제로 착각해 누르지 않게 한다.
 * @param tone 내 답을 고를 때 칸의 바탕색. 좁거나 글자가 크면 위아래로 놓인다.
 */
export function TwoChoices({
  question,
  selected,
  onChoose,
  tone,
}: {
  question: { a: string; b: string };
  selected: number | undefined;
  onChoose: (side: Side, timeStamp: number) => void;
  tone?: string;
}) {
  const shape = tone
    ? "min-h-[60px] flex-1 basis-[8.5rem] rounded-[16px] border-[3px] border-ink px-3 py-2.5 text-[1.0625rem]"
    : "min-h-[68px] w-full rounded-[18px] bg-paper px-[18px] py-3 text-[1.1875rem]";
  return (
    <div data-choices className={tone ? "flex flex-wrap gap-2.5" : "flex flex-col gap-2.5"}>
      {([question.a, question.b] as const).map((text, side) => (
        <button
          key={text}
          type="button"
          aria-pressed={selected === side}
          onClick={(event) => onChoose(side as Side, event.timeStamp)}
          style={tone && selected !== side ? { backgroundColor: tone } : undefined}
          className={`flex items-center justify-center text-center leading-[1.35] font-bold transition-transform duration-100 active:scale-[0.98] aria-pressed:bg-ink aria-pressed:text-paper ${shape}`}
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
