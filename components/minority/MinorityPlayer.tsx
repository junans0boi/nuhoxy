"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MINORITY_QUESTIONS } from "@/content/minority";
import { track } from "@/lib/analytics/track";
import { saveAnswers } from "@/lib/minority/client";
import { SITE_NAME } from "@/lib/site";
import { answer, back, START } from "@/lib/tests/progress";

/** 화면이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 350;

const GAME_TITLE = "너 혹시 정상이야?";

const BAR_LINK =
  "inline-flex min-h-11 items-center rounded-lg px-1.5 text-[15px] font-semibold text-text-muted transition-colors duration-[120ms] hover:text-text-primary";

/**
 * 한 화면 한 문항 양자택일. 투표는 결과 화면에서 한 번에 보낸다.
 * 짜임은 테스트 문항 화면과 같다: 자체 막대(로고 · 이름 · 나가기), 640px 한 단, 4px 진행 막대.
 */
export function MinorityPlayer() {
  const router = useRouter();
  const [progress, setProgress] = useState(START);
  const lockedUntil = useRef(0);
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("start", "minority");
  }, []);

  const { index } = progress;
  const total = MINORITY_QUESTIONS.length;
  const question = MINORITY_QUESTIONS[index];

  // 문항이 바뀌면 누른 버튼이 사라지므로 키보드 포커스를 새 문항 제목으로 옮긴다(첫 화면 제외).
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [index]);

  function move(next: typeof progress) {
    moved.current = true;
    setProgress(next);
  }

  function choose(choice: number, at: number) {
    if (!question || at < lockedUntil.current) return;
    lockedUntil.current = at + TAP_LOCK;
    const next = answer(progress, index, choice);
    move(next);
    if (next.index < total) return;

    saveAnswers(Object.fromEntries(MINORITY_QUESTIONS.map(({ id }, i) => [id, next.answers[i]])));
    track("complete", "minority");
    router.replace("/t/minority/result");
  }

  const current = Math.min(index + 1, total);

  return (
    <main className="min-h-dvh [word-break:keep-all]">
      <div className="mx-auto flex h-14 max-w-[1000px] items-center justify-between gap-6 px-5 lg:h-16 lg:px-8">
        <Link href="/" className="rounded text-[21px] leading-none font-extrabold tracking-[-0.04em]">
          {SITE_NAME}
        </Link>
        <p className="hidden truncate text-[15px] font-semibold text-text-muted lg:block">{GAME_TITLE}</p>
        <Link href="/t/minority" className={`${BAR_LINK} -mr-1.5`}>
          나가기
        </Link>
      </div>

      <div className="mx-auto max-w-[640px] px-5 pt-5 pb-12 lg:px-0 lg:pt-12">
        <div className="mb-7 flex items-center gap-3.5 lg:mb-10">
          <span aria-hidden className="min-w-[3.6em] text-sm font-bold text-text-muted tabular-nums">
            {current} / {total}
          </span>
          <div
            role="progressbar"
            aria-label="진행"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={index}
            aria-valuetext={`${total}문항 중 ${current}번째`}
            className="h-1 flex-1 overflow-hidden rounded-sm bg-border"
          >
            <div
              className="h-full bg-text-primary transition-[width] duration-[250ms] ease-out"
              style={{ width: `${(index / total) * 100}%` }}
            />
          </div>
        </div>

        {question ? (
          <>
            <div key={question.id} className="animate-fade-fast">
              <h1
                ref={heading}
                tabIndex={-1}
                className="mb-[22px] text-[23px] leading-[1.4] font-extrabold tracking-[-0.02em] lg:mb-7 lg:text-[30px]"
              >
                {question.text}
              </h1>
              <ol className="flex flex-col">
                {question.options.map((option, i) => (
                  <li key={`${question.id}-${i}`}>
                    {i === 1 && (
                      <p className="py-1.5 text-center text-[13px] font-bold text-text-muted" aria-hidden>
                        VS
                      </p>
                    )}
                    <button
                      type="button"
                      aria-pressed={progress.answers[index] === i}
                      onClick={(event) => choose(i, event.timeStamp)}
                      className="group flex min-h-[58px] w-full items-center gap-3.5 rounded-[14px] border border-border bg-bg px-4 py-3 text-left text-base leading-[1.45] font-semibold transition-colors duration-[120ms] hover:border-border-strong hover:bg-surface aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg lg:min-h-[60px] lg:px-[18px] lg:py-3.5 lg:text-[17px]"
                    >
                      <span
                        aria-hidden
                        className="hidden size-7 flex-none place-items-center rounded-lg bg-surface text-sm font-bold text-text-muted group-aria-pressed:bg-white/15 group-aria-pressed:text-bg lg:grid"
                      >
                        {i === 0 ? "A" : "B"}
                      </span>
                      {option}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => move(back(progress))}
                disabled={index === 0}
                className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-2.5 pl-1.5 text-[15px] font-semibold text-text-muted transition-colors duration-[120ms] not-disabled:hover:text-text-primary disabled:cursor-default disabled:text-[#B5B5BA]"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-[18px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
                >
                  <path d="M15 6l-6 6 6 6" />
                </svg>
                이전
              </button>
            </div>
          </>
        ) : (
          <p className="py-24 text-center text-text-muted" role="status">
            결과를 확인하는 중…
          </p>
        )}
      </div>
    </main>
  );
}
