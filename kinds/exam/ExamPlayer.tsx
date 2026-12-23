"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { Face } from "@/components/Face";
import { Peek } from "@/components/play/Peek";
import { PlayFrame } from "@/components/play/PlayFrame";
import { usePlay } from "@/components/play/usePlay";
import { CHOICE, useQuestion } from "@/components/play/useQuestion";
import { buttonClass } from "@/components/ui";
import { examResult, examScore } from "@/lib/content/score";
import type { ColorKey, Face as FaceSpec } from "@/lib/content/types";
import type { ExamQuestion } from "./questions";
import { keepQuotes } from "@/lib/design/text";

/** 채점 표시. 색 말고 모양과 글자로도 알 수 있게 한다. */
function Mark({ right, children }: { right: boolean; children: string }) {
  return (
    <span className="ml-3 inline-flex flex-none items-center gap-1.5 text-[0.9375rem] font-extrabold">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[1.15em] fill-none stroke-current stroke-[3.4] [stroke-linecap:round]">
        {right ? <circle cx="10" cy="10" r="7.5" /> : <path d="M4 4l12 12M16 4L4 16" />}
      </svg>
      {children}
    </span>
  );
}

/** 누르면 그 자리에서 채점하고, 해설을 읽은 뒤 "다음"으로 넘어간다. 고른 답은 바꿀 수 없다. */
export function ExamPlayer({
  slug,
  color,
  face,
  questions,
  results,
}: {
  slug: string;
  color: ColorKey;
  face: FaceSpec;
  questions: readonly ExamQuestion[];
  results: readonly { key: string; min: number }[];
}) {
  const play = usePlay({
    slug,
    counts: questions.map((question) => question.choices.length),
    resultKeys: results.map((result) => result.key),
    finish: (answers) => ({ key: examResult({ questions, results }, answers), score: examScore({ questions }, answers) }),
    stay: true,
  });
  const { index, total, selected, choose, next, back, peeking, skipPeek } = play;
  const { text, choices, answer, note } = questions[index];
  const answered = selected !== undefined;
  const right = selected === answer;

  const { heading, onKeyDown: onNumberKey } = useQuestion(play);
  const verdict = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  /** 방금 고른 문항. 지난 문항으로 돌아왔을 때는 질문부터 읽게 둔다. */
  const picked = useRef<number | null>(null);
  function pick(choice: number, timeStamp: number) {
    picked.current = index;
    choose(choice, timeStamp);
  }
  useEffect(() => {
    if (!answered || picked.current !== index) return;
    verdict.current?.focus({ preventScroll: true });
    // 해설 종이는 보기 아래 흐름 안에 붙는다. 종이가 다 보이게 내리되, 고른 보기와 정답은 화면 안에 남긴다.
    // 둘 다 들어가지 않으면(작은 화면, 큰 글자) 맞았는지 틀렸는지 한 줄은 보이게 한다. 나머지는 화면을 내려 읽는다.
    const marks = [selected, answer].flatMap((i) => list.current?.children[i]?.getBoundingClientRect() ?? []);
    const title = verdict.current?.firstElementChild?.getBoundingClientRect();
    const end = nextButton.current?.getBoundingClientRect();
    if (marks.length === 0 || !title || !end) return;
    const view = window.innerHeight;
    const keepMarks = Math.min(...marks.map((mark) => mark.top)) - 12;
    const down = Math.max(title.bottom + 12 - view, Math.min(end.bottom + 16 - view, keepMarks));
    if (down <= 0) return;
    window.scrollTo({ top: window.scrollY + down, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [answered, index, selected, answer]);

  // 숫자 키로 고른 뒤 Enter로 넘어간다. 버튼이나 링크 위에서는 원래 하던 일을 한다.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.repeat || (event.target as Element).closest("a, button")) return;
    next(event.timeStamp);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <PlayFrame
      slug={slug}
      color={color}
      index={index}
      total={total}
      onBack={back}
      footer={
        answered && (
          <>
            <div
              ref={verdict}
              tabIndex={-1}
              role="group"
              aria-labelledby="verdict"
              aria-describedby="note"
            >
              <h2 id="verdict" className="font-title text-2xl">
                {right ? "딩동댕, 맞았어요!" : "땡, 틀렸어요"}
              </h2>
              <div id="note" className="mt-1.5 leading-[1.55]">
                {!right && <p className="font-extrabold">정답은 ‘{choices[answer]}’</p>}
                <p>{note}</p>
              </div>
            </div>
            <button ref={nextButton} type="button" onClick={(event) => next(event.timeStamp)} className={`${buttonClass("ink")} mt-4`}>
              {index + 1 < total ? "다음" : "결과 보기"}
            </button>
          </>
        )
      }
    >
      <Face
        face={answered ? { ...face, eyes: right ? "happy" : "cross", mouth: right ? "laugh" : "wavy" } : face}
        className="mx-auto mt-4 w-[clamp(56px,calc(100dvh-570px),150px)]"
      />
      <div onKeyDown={onNumberKey}>
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-title mt-3 mb-5 flex min-h-[2.4em] items-center justify-center text-center text-2xl"
        >
          {keepQuotes(text)}
        </h1>
        <ol ref={list} className="flex flex-col gap-2.5">
          {choices.map((choice, i) => (
            <li key={`${index}-${i}`}>
              {answered ? (
                <div className={`${CHOICE} justify-between ${i === selected ? "bg-ink text-paper" : i === answer ? "bg-paper" : "bg-paper/45"}`}>
                  {choice}
                  {i === answer && <Mark right>정답</Mark>}
                  {i === selected && !right && <Mark right={false}>내 답</Mark>}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(event) => pick(i, event.timeStamp)}
                  className={`${CHOICE} bg-paper transition-transform duration-100 active:scale-[0.98]`}
                >
                  {choice}
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
      {peeking && <Peek color={color} face={face} onSkip={skipPeek} />}
    </PlayFrame>
  );
}
