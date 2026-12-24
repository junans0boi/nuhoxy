"use client";

import { useSyncExternalStore } from "react";
import { Chevron } from "@/components/Chevron";
import { useResultView } from "@/components/result/useResultView";
import { buttonClass, SHEET } from "@/components/ui";
import type { ScoreRange } from "@/lib/play/exam";
import { parseAnswers, readAnswers, subscribe } from "@/lib/play/store";
import type { ExamQuestion } from "./questions";
import { keepQuotes } from "@/lib/design/text";

interface Props {
  slug: string;
  resultKey: string;
  exam: ScoreRange;
  questions: readonly ExamQuestion[];
}

/** 이 탭에서 방금 이 결과를 받은 사람의 답. 링크나 보관함으로 열었으면 null */
function useSolved({ slug, resultKey, exam, questions }: Props): number[] | null {
  const { own } = useResultView(slug, resultKey, exam);
  const answers = parseAnswers(
    useSyncExternalStore(subscribe, () => readAnswers(slug), () => null),
    questions.map((question) => question.choices.length),
  );
  return own && !own.savedOn && answers.length === questions.length ? answers : null;
}

/** 틀린 문항 다시 보기. 푼 사람에게만 나온다. */
export function MissedQuestions(props: Props) {
  const answers = useSolved(props);
  if (!answers) return null;
  const missed = props.questions.flatMap((question, i) => (answers[i] === question.answer ? [] : [{ ...question, number: i + 1, mine: answers[i] }]));

  if (missed.length === 0) {
    return <p className={`${SHEET} mt-9 p-4 leading-[1.5] font-bold`}>전부 맞혔어요. 다시 볼 문항이 없어요.</p>;
  }
  return (
    <details className="group mt-9">
      <summary className={`${buttonClass("key")} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        틀린 문항 {missed.length}개 다시 보기
        <Chevron />
      </summary>
      <ol className={`${SHEET} mt-3.5 divide-y divide-line px-4`}>
        {missed.map(({ number, text, choices, answer, mine, note }) => (
          <li key={number} className="py-4 leading-[1.55]">
            <h2 className="text-[1.0625rem] leading-[1.45] font-extrabold">
              {number}. {keepQuotes(text)}
            </h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              <dt className="text-muted">내 답</dt>
              <dd>{choices[mine]}</dd>
              <dt className="text-muted">정답</dt>
              <dd className="font-extrabold">{choices[answer]}</dd>
            </dl>
            <p className="mt-2">{note}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
