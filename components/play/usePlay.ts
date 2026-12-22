"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics/track";
import {
  clearOutcome,
  type Outcome,
  parseAnswers,
  readAnswers,
  readOutcome,
  saveAnswers,
  saveOutcome,
  subscribe,
} from "@/lib/play/store";

/** 고른 답을 검게 보여 준 뒤 다음 문항으로 넘어가기까지(ms) */
const SELECT_DELAY = 180;
/** 문항이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 300;
/** pushState는 popstate를 일으키지 않아 따로 알린다. */
const STEP_EVENT = "play:step";

/**
 * 몇 번째 문항인지는 주소의 ?q=(1부터)에 있다. 문항마다 방문 기록이 하나씩 쌓여
 * 휴대폰의 뒤로 가기가 앞 문항으로 돌아가고, 새로고침해도 그 자리다.
 */
function subscribeStep(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  window.addEventListener(STEP_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(STEP_EVENT, listener);
  };
}
const readStep = () => Math.max(0, Number(new URLSearchParams(window.location.search).get("q") ?? 1) - 1) || 0;

export interface PlayState {
  /** 지금 문항(0부터) */
  index: number;
  total: number;
  /** 지금까지 고른 답 */
  answers: number[];
  /** 지금 문항에서 고른 보기. 되돌아온 문항이면 전에 고른 것 */
  selected: number | undefined;
  /** 보기를 고른다. 연타는 무시한다. 마지막 문항이면 바로 결과로 간다. */
  choose: (choice: number, timeStamp: number) => void;
  /** 앞 문항으로 */
  back: () => void;
}

/**
 * 한 문항씩 고르는 화면의 상태: 답 저장, 되돌아가기, 새로고침 복원, 측정, 결과로 이동.
 * @param counts 문항마다의 보기 수
 * @param resultKeys 나올 수 있는 결과. 첫 답을 고르면 미리 받아 두어, 그 뒤 연결이 끊겨도 결과가 나온다.
 * @param finish 답 → 결과. 순수 함수여야 한다.
 */
export function usePlay({
  slug,
  counts,
  resultKeys,
  finish,
}: {
  slug: string;
  counts: readonly number[];
  resultKeys: readonly string[];
  finish: (answers: readonly number[]) => Outcome;
}): PlayState {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, () => readAnswers(slug), () => null);
  const step = useSyncExternalStore(subscribeStep, readStep, () => 0);
  const answers = parseAnswers(raw, counts);
  const total = counts.length;
  // 아직 안 푼 문항을 건너뛴 주소로 들어오면 풀던 자리로 보낸다.
  const index = Math.min(step, answers.length, total - 1);

  const [pending, setPending] = useState<{ index: number; choice: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const lockedUntil = useRef(0);

  // 넘어가기 전에 뒤로 가거나 화면을 떠나면 예약한 이동을 취소한다.
  useEffect(() => () => window.clearTimeout(timer.current), [index]);

  const resultPath = (key: string) => `/t/${slug}/r/${key}`;
  const started = answers.length > 0;
  const prefetchResults = useEffectEvent(() => resultKeys.forEach((key) => router.prefetch(resultPath(key))));
  useEffect(() => {
    if (started) prefetchResults();
  }, [started]);

  function choose(choice: number, timeStamp: number) {
    if (choice >= counts[index] || timeStamp < lockedUntil.current) return;
    lockedUntil.current = timeStamp + SELECT_DELAY + TAP_LOCK;
    if (!started) {
      clearOutcome(slug);
      track("start", slug);
    }
    const next = answers.slice();
    next[index] = choice;
    saveAnswers(slug, next);
    setPending({ index, choice });

    timer.current = window.setTimeout(() => {
      setPending(null);
      if (index + 1 < total) {
        window.history.pushState(null, "", `?q=${index + 2}`);
        window.dispatchEvent(new Event(STEP_EVENT));
        window.scrollTo(0, 0);
        return;
      }
      if (readOutcome(slug) === null) track("complete", slug);
      const outcome = finish(next);
      saveOutcome(slug, outcome);
      router.push(resultPath(outcome.key));
    }, SELECT_DELAY);
  }

  return {
    index,
    total,
    answers,
    selected: pending?.index === index ? pending.choice : answers[index],
    choose,
    back: () => window.history.back(),
  };
}
