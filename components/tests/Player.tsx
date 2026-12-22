"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { track } from "@/lib/analytics/track";
import { SITE_NAME } from "@/lib/site";
import { matchScore, pickResult } from "@/lib/tests/engine";
import { saveLastResult } from "@/lib/tests/last-result";
import { answer, back, START } from "@/lib/tests/progress";
import type { Question } from "@/lib/tests/types";

/** 고른 답을 검게 보여 준 뒤 다음 문항으로 넘어가기까지(ms). 움직임을 줄이면 짧게 */
const SELECT_DELAY = 200;
const SELECT_DELAY_REDUCED = 80;
/** 화면이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 350;

const BAR_LINK =
  "inline-flex min-h-11 items-center rounded-lg px-1.5 text-[15px] font-semibold text-text-muted underline-offset-4 transition-colors duration-[120ms] hover:text-text-primary";

/** 한 화면 한 문항(목업 #play). 답은 브라우저에만 있다. 광고와 사이트 머리막대가 없다(D25). */
export function Player({
  slug,
  testTitle,
  questions,
  keys,
}: {
  slug: string;
  testTitle: string;
  questions: Question[];
  keys: string[];
}) {
  const router = useRouter();
  const [progress, setProgress] = useState(START);
  /** 고른 뒤 넘어가기 전까지 검게 보이는 답 */
  const [pending, setPending] = useState<number | null>(null);
  const lockedUntil = useRef(0);
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownIndex = useRef(0);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track("start", slug);
  }, [slug]);

  const { index } = progress;
  const question = questions[index];
  const total = questions.length;

  // 문항이 바뀌면 화면 읽기 프로그램과 키보드 사용자가 새 질문부터 보도록 제목으로 포커스를 옮긴다.
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  function finish(answers: number[]) {
    const test = { questions, results: keys.map((key) => ({ key })) };
    const result = pickResult(test, answers);
    saveLastResult(slug, { result, score: matchScore(test, answers, result) });
    track("complete", slug);
    const friend = new URLSearchParams(window.location.search).get("f");
    const query = friend && keys.includes(friend) ? `?f=${friend}` : "";
    // 뒤로 가기가 끝난 문항 화면으로 돌아가지 않게 바꿔치기한다.
    router.replace(`/r/${slug}/${result}${query}`);
  }

  function choose(choice: number, at: number) {
    if (!question || choice >= question.choices.length || pending !== null || at < lockedUntil.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? SELECT_DELAY_REDUCED : SELECT_DELAY;
    lockedUntil.current = at + delay + TAP_LOCK;
    const next = answer(progress, index, choice);
    setPending(choice);
    window.setTimeout(() => {
      setPending(null);
      setProgress(next);
      if (next.index >= total) finish(next.answers);
    }, delay);
  }

  // PC: 숫자 키 1~4로 답한다.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
    const number = Number(event.key);
    if (!Number.isInteger(number) || number < 1 || number > 4) return;
    event.preventDefault();
    choose(number - 1, event.timeStamp);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const current = Math.min(index + 1, total);

  return (
    <div className="min-h-dvh [word-break:keep-all]">
      <header className="mx-auto flex h-14 max-w-[1000px] items-center justify-between gap-6 px-5 lg:h-16 lg:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center rounded text-[21px] leading-none font-extrabold tracking-[-0.04em]">
          {SITE_NAME}
        </Link>
        <p className="hidden truncate text-[15px] font-semibold text-text-muted lg:block">{testTitle}</p>
        <Link href={`/t/${slug}`} className={BAR_LINK}>
          나가기
        </Link>
      </header>

      <main className="mx-auto max-w-[640px] px-5 pt-5 pb-12 lg:px-0 lg:pt-12 lg:pb-[72px]">
        <div className="mb-7 flex items-center gap-3.5 lg:mb-10">
          <span aria-hidden="true" className="min-w-[3.6em] text-sm font-bold text-text-muted tabular-nums">
            {current} / {total}
          </span>
          <div
            role="progressbar"
            aria-label="진행"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={current}
            aria-valuetext={`${total}문항 중 ${current}번째`}
            className="h-1 flex-1 overflow-hidden rounded-sm bg-border"
          >
            <div
              className="h-full bg-text-primary transition-[width] duration-[250ms] ease-out"
              style={{ width: `${(current / total) * 100}%` }}
            />
          </div>
        </div>

        {question ? (
          <>
            <div key={index} className="animate-fade-fast">
              <h1
                ref={heading}
                tabIndex={-1}
                className="mb-[22px] text-[23px] leading-[1.4] font-extrabold tracking-[-0.02em] lg:mb-7 lg:text-[30px]"
              >
                {question.text}
              </h1>
              <ol className="flex flex-col gap-2.5">
                {question.choices.map((choice, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      aria-pressed={(pending ?? progress.answers[index]) === i}
                      onClick={(event) => choose(i, event.timeStamp)}
                      className="group flex min-h-[58px] w-full items-center gap-3.5 rounded-[14px] border border-border bg-bg px-4 py-3 text-left text-base leading-[1.45] font-semibold transition-colors duration-[120ms] hover:border-border-strong hover:bg-surface aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg lg:min-h-[60px] lg:px-[18px] lg:py-3.5 lg:text-[17px]"
                    >
                      <span
                        aria-hidden="true"
                        className="hidden size-7 flex-none place-items-center rounded-lg bg-surface text-sm leading-none font-bold text-text-muted group-aria-pressed:bg-white/15 group-aria-pressed:text-bg lg:grid"
                      >
                        {i + 1}
                      </span>
                      <span>{choice.text}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={index === 0 || pending !== null}
                onClick={() => setProgress(back(progress))}
                className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-2.5 pl-1.5 text-[15px] font-semibold text-text-muted not-disabled:hover:text-text-primary disabled:cursor-default disabled:text-[#B5B5BA]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-[18px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
                >
                  <path d="M15 6l-6 6 6 6" />
                </svg>
                이전 문항
              </button>
              <p className="hidden text-sm text-text-muted lg:block">
                숫자 키 1~{question.choices.length}로 골라도 돼요
              </p>
            </div>
          </>
        ) : (
          <p className="py-24 text-center text-text-muted" role="status">
            결과를 확인하는 중…
          </p>
        )}
      </main>
    </div>
  );
}
