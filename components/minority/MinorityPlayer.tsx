"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MINORITY_QUESTIONS } from "@/content/minority";
import { track } from "@/lib/analytics/track";
import { saveAnswers } from "@/lib/minority/client";
import { answer, back, START } from "@/lib/tests/progress";

/** 화면이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 350;

/** 한 화면 한 문항 양자택일. 투표는 결과 화면에서 한 번에 보낸다. */
export function MinorityPlayer() {
  const router = useRouter();
  const [progress, setProgress] = useState(START);
  const lockedUntil = useRef(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("start", "minority");
  }, []);

  const { index } = progress;
  const total = MINORITY_QUESTIONS.length;
  const question = MINORITY_QUESTIONS[index];

  function choose(choice: number, at: number) {
    if (!question || at < lockedUntil.current) return;
    lockedUntil.current = at + TAP_LOCK;
    const next = answer(progress, index, choice);
    setProgress(next);
    if (next.index < total) return;

    saveAnswers(Object.fromEntries(MINORITY_QUESTIONS.map(({ id }, i) => [id, next.answers[i]])));
    track("complete", "minority");
    router.replace("/t/minority/result");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-4 [word-break:keep-all]">
      <div className="flex min-h-11 items-center justify-between text-sm text-text-muted">
        {index > 0 && question ? (
          <button type="button" onClick={() => setProgress(back(progress))} className="min-h-11 pr-4">
            ← 이전
          </button>
        ) : (
          <Link href="/t/minority" className="inline-flex min-h-11 items-center pr-4">
            ← 나가기
          </Link>
        )}
        <span className="font-bold tabular-nums">
          {Math.min(index + 1, total)} / {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="진행"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index}
        className="h-1 w-full overflow-hidden rounded-full bg-border"
      >
        <div className="h-full bg-text-primary transition-[width] duration-[250ms] ease-out" style={{ width: `${(index / total) * 100}%` }} />
      </div>

      {question ? (
        <>
          <div className="flex flex-1 items-center py-8">
            <h1 aria-live="polite" className="w-full text-center text-2xl leading-snug font-extrabold">
              {question.text}
            </h1>
          </div>
          <ul className="flex flex-col gap-3 pb-4">
            {question.options.map((option, i) => (
              <li key={`${question.id}-${i}`}>
                {i === 1 && (
                  <p className="mb-3 text-center text-sm font-bold text-text-muted" aria-hidden>
                    VS
                  </p>
                )}
                <button
                  type="button"
                  aria-pressed={progress.answers[index] === i}
                  onClick={(event) => choose(i, event.timeStamp)}
                  className="min-h-24 w-full rounded-2xl border border-border bg-bg px-4 py-5 text-center text-lg font-bold transition-colors duration-[120ms] hover:border-border-strong hover:bg-surface aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg"
                >
                  {option}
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
