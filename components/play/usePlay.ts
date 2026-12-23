"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics/track";
import {
  clearAnswers,
  clearOutcome,
  type Outcome,
  parseAnswers,
  readAnswers,
  readOutcome,
  saveAnswers,
  saveOutcome,
  subscribe,
} from "@/lib/play/store";
import { readVersus } from "@/lib/play/versus";

/** 고른 답을 검게 보여 준 뒤 다음 문항으로 넘어가기까지(ms) */
const SELECT_DELAY = 180;
/** 문항이 바뀐 직후의 두 번째 터치가 다음 문항에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 300;
/**
 * 마지막 답 뒤 "다 봤다…"를 보여 주는 시간(ms). 결과를 그리는 시간까지 더해 1초를 넘기지 않게 잡는다.
 * 기다림이 되지 않게 누르면 바로 넘어간다.
 */
export const PEEK_TIME = 700;
/** pushState는 popstate를 일으키지 않아 따로 알린다. */
const STEP_EVENT = "play:step";

/**
 * 몇 번째 문항인지는 주소의 ?q=(1부터)에 있다. 문항마다 방문 기록이 하나씩 쌓여
 * 휴대폰의 뒤로 가기가 앞 문항으로 돌아가고, 새로고침해도 그 자리다.
 * ?q=가 없으면 소개나 결과에서 새로 들어온 것이다.
 */
function subscribeStep(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  window.addEventListener(STEP_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(STEP_EVENT, listener);
  };
}
const readStep = () => Math.max(0, Math.trunc(Number(new URLSearchParams(window.location.search).get("q") ?? 1)) - 1) || 0;

/** 이 기록 바로 앞에 문항의 기록이 몇 개 이어져 있는가 */
const stepsBehind = () => (window.history.state as { playSteps?: number } | null)?.playSteps ?? 0;

/** 다음 문항으로. 앞에 문항이 몇 개 쌓였는지 같이 남긴다. */
function pushStep(index: number) {
  window.history.pushState({ playSteps: stepsBehind() + 1 }, "", `?q=${index + 1}`);
  window.dispatchEvent(new Event(STEP_EVENT));
}

/** 기록을 늘리지 않고 문항만 바꾼다. Next가 기록에 적어 둔 값은 그대로 둔다(잃으면 뒤로 가기가 멈춘다). */
function replaceStep(index: number) {
  window.history.replaceState(window.history.state, "", `?q=${index + 1}`);
  window.dispatchEvent(new Event(STEP_EVENT));
}

function goBack(index: number) {
  if (stepsBehind() > 0) window.history.back();
  // 풀던 자리로 바로 들어온 경우에는 앞 문항의 기록이 없다.
  else if (index > 0) replaceStep(index - 1);
}

/**
 * 문항마다 쌓인 기록을 첫 문항까지 되감은 뒤 replace로 결과를 그 자리에 넣는다.
 * 그래야 결과에서 뒤로 가기 한 번에 소개 화면(문항으로 바로 들어왔으면 그 앞)이 나온다.
 */
function rewind(replace: () => void) {
  const steps = stepsBehind();
  if (steps === 0) return replace();
  const done = () => {
    window.removeEventListener("popstate", onPop);
    window.clearTimeout(giveUp);
    replace();
  };
  // Next도 같은 신호로 되감은 주소를 읽는다. 그보다 늦게 옮겨야 결과로 가는 이동이 덮이지 않는다.
  const onPop = () => window.setTimeout(done);
  // 되감지 못하는 브라우저에서도 결과는 나와야 한다.
  const giveUp = window.setTimeout(done, 1000);
  window.addEventListener("popstate", onPop);
  window.history.go(-steps);
}

export interface PlayState {
  /** 지금 문항(0부터) */
  index: number;
  total: number;
  /** 지금까지 고른 답 */
  answers: number[];
  /** 지금 문항에서 고른 보기. 되돌아온 문항이면 전에 고른 것 */
  selected: number | undefined;
  /** 보기를 고른다. 연타는 무시한다. 마지막 문항이면 바로 결과로 간다. stay면 답만 남기고 멈춘다. */
  choose: (choice: number, timeStamp: number) => void;
  /** 답을 고른 문항에서 다음으로. 마지막 문항이면 결과로 간다. stay일 때 쓴다. */
  next: (timeStamp: number) => void;
  /** 앞 문항으로 */
  back: () => void;
  /** 마지막 답 뒤 결과로 넘어가기 전 "다 봤다…"를 보여 주는 중. 움직임을 줄인 기기에서는 늘 false */
  peeking: boolean;
  /** "다 봤다…"를 건너뛰고 바로 결과로 */
  skipPeek: () => void;
}

/**
 * 한 문항씩 고르는 화면의 상태: 답 저장, 되돌아가기, 새로고침 복원, 측정, 결과로 이동.
 * @param counts 문항마다의 보기 수
 * @param resultKeys 나올 수 있는 결과. 첫 답을 고르면 미리 받아 두어, 그 뒤 연결이 끊겨도 결과가 나온다.
 * @param finish 답 → 결과. 순수 함수여야 한다.
 * @param stay 고른 뒤 그 문항에 머문다(해설을 보여 주는 형식). 한 번 고른 답은 못 바꾸고, next로 넘어간다.
 */
export function usePlay({
  slug,
  counts,
  resultKeys,
  finish,
  stay = false,
}: {
  slug: string;
  counts: readonly number[];
  resultKeys: readonly string[];
  finish: (answers: readonly number[]) => Outcome;
  stay?: boolean;
}): PlayState {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, () => readAnswers(slug), () => null);
  const step = useSyncExternalStore(subscribeStep, readStep, () => 0);
  const answers = parseAnswers(raw, counts);
  const total = counts.length;
  // 아직 안 푼 문항을 건너뛴 주소로 들어오면 풀던 자리로 보낸다.
  // 결과로 가려고 기록을 되감는 동안에는 마지막 문항을 그대로 보여 준다.
  const [leaving, setLeaving] = useState(false);
  const index = leaving ? total - 1 : Math.min(step, answers.length, total - 1);

  const [peeking, setPeeking] = useState(false);
  const endPeek = useRef<() => void>(() => {});

  const [pending, setPending] = useState<{ index: number; choice: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const lockedUntil = useRef(0);

  // 넘어가기 전에 뒤로 가거나 화면을 떠나면 예약한 이동을 취소한다.
  useEffect(() => () => window.clearTimeout(timer.current), [index]);

  // 새로 들어왔을 때: 풀다 나갔으면 풀던 자리에서 잇고, 결과까지 본 답이 남아 있으면 처음부터 다시 한다.
  // 다 고르고 결과를 안 본 채 나갔으면 마지막 문항이다.
  const enter = useEffectEvent(() => {
    if (new URLSearchParams(window.location.search).has("q")) return;
    // 첫 화면은 서버 값으로 그려지므로 저장된 답을 직접 읽는다.
    const answered = parseAnswers(readAnswers(slug), counts).length;
    const finished = answered === total && readOutcome(slug) !== null;
    if (finished) clearAnswers(slug);
    replaceStep(finished ? 0 : Math.min(answered, total - 1));
  });
  useEffect(() => enter(), []);

  const resultPath = (key: string) => `/t/${slug}/r/${key}`;
  const started = answers.length > 0;
  const prefetchResults = useEffectEvent(() => resultKeys.forEach((key) => router.prefetch(resultPath(key))));
  useEffect(() => {
    if (started) prefetchResults();
  }, [started]);

  function goNext(all: readonly number[]) {
    if (index + 1 < total) {
      pushStep(index + 1);
      window.scrollTo(0, 0);
      return;
    }
    if (readOutcome(slug) === null) {
      track("complete", slug);
      // 친구의 대결 링크로 와서 끝냈다. 결과 화면 맨 위에 두 결과가 한 장으로 나온다.
      if (readVersus(slug) !== null) track("vs_complete", slug);
    }
    const outcome = finish(all);
    saveOutcome(slug, outcome);
    setLeaving(true);
    // 기록을 되감는 동안 "다 봤다…"를 보여 주고, 둘 다 끝나면 결과로 간다. 움직임을 줄인 기기에서는 기다리지 않는다.
    const peek = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const peeked = new Promise<void>((done) => {
      if (!peek) return done();
      setPeeking(true);
      const timer = window.setTimeout(done, PEEK_TIME);
      endPeek.current = () => {
        window.clearTimeout(timer);
        done();
      };
    });
    rewind(() => void peeked.then(() => router.replace(resultPath(outcome.key))));
  }

  function choose(choice: number, timeStamp: number) {
    if (leaving || choice >= counts[index] || timeStamp < lockedUntil.current) return;
    if (stay && answers[index] !== undefined) return;
    lockedUntil.current = timeStamp + (stay ? 0 : SELECT_DELAY) + TAP_LOCK;
    if (!started) {
      clearOutcome(slug);
      track("start", slug);
    }
    const next = answers.slice();
    next[index] = choice;
    saveAnswers(slug, next);
    if (stay) return;
    setPending({ index, choice });

    timer.current = window.setTimeout(() => {
      setPending(null);
      goNext(next);
    }, SELECT_DELAY);
  }

  return {
    index,
    total,
    answers,
    selected: pending?.index === index ? pending.choice : answers[index],
    choose,
    next: (timeStamp) => {
      if (leaving || answers[index] === undefined || timeStamp < lockedUntil.current) return;
      lockedUntil.current = timeStamp + TAP_LOCK;
      goNext(answers);
    },
    back: () => goBack(index),
    peeking,
    skipPeek: () => endPeek.current(),
  };
}
