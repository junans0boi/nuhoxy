"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics/track";
import { matchScore, pickResult } from "@/lib/tests/engine";
import { saveLastResult } from "@/lib/tests/last-result";
import { answer, back, START } from "@/lib/tests/progress";
import type { Question } from "@/lib/tests/types";

/** 화면이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 350;

/** 한 화면 한 문항. 답은 브라우저에만 있다. */
export function Player({ slug, questions, keys }: { slug: string; questions: Question[]; keys: string[] }) {
  const router = useRouter();
  const [progress, setProgress] = useState(START);
  const lockedUntil = useRef(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("start", slug);
  }, [slug]);

  const { index } = progress;
  const question = questions[index];

  function choose(choice: number, at: number) {
    if (!question || at < lockedUntil.current) return;
    lockedUntil.current = at + TAP_LOCK;
    const next = answer(progress, index, choice);
    setProgress(next);
    if (next.index < questions.length) return;

    const test = { questions, results: keys.map((key) => ({ key })) };
    const result = pickResult(test, next.answers);
    saveLastResult(slug, { result, score: matchScore(test, next.answers, result) });
    track("complete", slug);
    const friend = new URLSearchParams(window.location.search).get("f");
    const query = friend && keys.includes(friend) ? `?f=${friend}` : "";
    // 뒤로 가기가 끝난 문항 화면으로 돌아가지 않게 바꿔치기한다.
    router.replace(`/r/${slug}/${result}${query}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-4 [word-break:keep-all]">
      <div className="flex min-h-11 items-center justify-between text-sm text-text-muted">
        {index > 0 && question ? (
          <button type="button" onClick={() => setProgress(back(progress))} className="min-h-11 pr-4">
            ← 이전
          </button>
        ) : (
          <Link href={`/t/${slug}`} className="inline-flex min-h-11 items-center pr-4">
            ← 나가기
          </Link>
        )}
        <span className="font-bold tabular-nums">
          {Math.min(index + 1, questions.length)} / {questions.length}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="진행"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={index}
        className="h-1 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full bg-text-primary transition-[width] duration-[250ms] ease-out"
          style={{ width: `${(index / questions.length) * 100}%` }}
        />
      </div>

      {question ? (
        <>
          <div className="flex flex-1 items-center py-8">
            <h1 aria-live="polite" className="w-full text-center text-2xl leading-snug font-extrabold">
              {question.text}
            </h1>
          </div>
          <ul className="flex flex-col gap-3 pb-4">
            {question.choices.map((choice, i) => (
              <li key={`${index}-${i}`}>
                <button
                  type="button"
                  aria-pressed={progress.answers[index] === i}
                  onClick={(event) => choose(i, event.timeStamp)}
                  className="min-h-14 w-full rounded-[14px] border border-border bg-bg px-4 py-4 text-left leading-6 font-semibold transition-colors duration-[120ms] hover:border-border-strong hover:bg-surface aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg"
                >
                  {choice.text}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="flex flex-1 items-center justify-center text-text-muted" role="status">
          결과를 확인하는 중…
        </p>
      )}
    </main>
  );
}
