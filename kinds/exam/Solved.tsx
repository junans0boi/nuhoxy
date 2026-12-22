"use client";

import { useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui";
import { examScore } from "@/lib/content/score";
import { parseAnswers, parseOutcome, readAnswers, readOutcome, subscribe } from "@/lib/play/store";
import type { ExamQuestion } from "./questions";

interface Props {
  slug: string;
  resultKey: string;
  questions: readonly ExamQuestion[];
}

/** 이 탭에서 방금 이 결과를 받은 사람의 답. 링크로 온 사람이면 null이라 등급까지만 보인다. */
function useSolved({ slug, resultKey, questions }: Props): number[] | null {
  const outcome = parseOutcome(useSyncExternalStore(subscribe, () => readOutcome(slug), () => null));
  const answers = parseAnswers(
    useSyncExternalStore(subscribe, () => readAnswers(slug), () => null),
    questions.map((question) => question.choices.length),
  );
  return outcome?.key === resultKey && answers.length === questions.length ? answers : null;
}

/** 결과 이름 위: 푼 사람에게는 맞힌 개수까지 */
export function ScoreLabel({ grade, ...props }: Props & { grade: number }) {
  const answers = useSolved(props);
  if (!answers) return `${grade}등급`;
  return `${props.questions.length}문항 중 ${examScore(props, answers)}개 맞힘, ${grade}등급`;
}

/** 틀린 문항 다시 보기. 푼 사람에게만 나온다. */
export function MissedQuestions(props: Props) {
  const answers = useSolved(props);
  if (!answers) return null;
  const missed = props.questions.flatMap((question, i) => (answers[i] === question.answer ? [] : [{ ...question, number: i + 1, mine: answers[i] }]));

  if (missed.length === 0) {
    return <p className="mt-8 rounded-[18px] bg-soft px-[18px] py-4 leading-[1.5] font-bold">전부 맞혔어요. 다시 볼 문항이 없어요.</p>;
  }
  return (
    <details className="group mt-8">
      <summary className={`${buttonClass("soft")} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        틀린 문항 {missed.length}개 다시 보기
        <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[1em] fill-none stroke-current stroke-[3] [stroke-linecap:round] [stroke-linejoin:round] group-open:rotate-180">
          <path d="M4 7l6 6 6-6" />
        </svg>
      </summary>
      <ol className="mt-2 divide-y divide-line">
        {missed.map(({ number, text, choices, answer, mine, note }) => (
          <li key={number} className="py-5 leading-[1.55]">
            <h3 className="text-[1.0625rem] leading-[1.45] font-extrabold">
              {number}. {text}
            </h3>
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
