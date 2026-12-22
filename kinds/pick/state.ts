"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { PickItem } from "@/lib/content/types";
import { QUESTIONS } from "@/lib/pick/code";
import { type Device, parseDevice, readDevice, subscribeDevice } from "@/lib/pick/device";
import { parseAnswers, readAnswers, subscribe } from "@/lib/play/store";

/** 브라우저에 넘기는 콘텐츠. 결과 글은 뺀다. */
export type PickData = Pick<PickItem, "slug" | "shareText" | "color" | "face" | "version" | "questions">;
export type Stages = readonly { key: string; min: number }[];

/** 고른 답을 검게 보여 준 뒤 넘어가기까지(ms) */
const SELECT_DELAY = 180;
/** 화면이 바뀐 직후의 두 번째 터치가 다음 버튼에 들어가지 않게 막는 시간(ms) */
const TAP_LOCK = 300;

export const useDevice = (slug: string): Device =>
  parseDevice(useSyncExternalStore(subscribeDevice, () => readDevice(slug), () => null));

/** 이 탭에서 고르던 답 */
export const useProgress = (key: string, choices: number): number[] =>
  parseAnswers(useSyncExternalStore(subscribe, () => readAnswers(key), () => null), Array<number>(QUESTIONS).fill(choices));

/** 다음 문항으로. 문항마다 방문 기록이 쌓여 휴대폰의 뒤로 가기가 앞 문항으로 돌아간다. 나머지 쿼리는 둔다. */
export function pushStep(index: number): void {
  const params = new URLSearchParams(window.location.search);
  params.set("q", String(index + 1));
  window.history.pushState(null, "", `?${params}`);
  window.scrollTo(0, 0);
}

/**
 * 누르면 잠깐 뒤에 넘어가는 동작 하나를 맡는다. 연타는 무시한다.
 * @param place 지금 화면. 넘어가기 전에 뒤로 가서 이 값이 바뀌면 예약한 이동을 취소한다.
 */
export function useAdvance(place: string) {
  const timer = useRef<number | undefined>(undefined);
  const lockedUntil = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), [place]);

  return (timeStamp: number, now: () => void, later?: () => void) => {
    if (timeStamp < lockedUntil.current) return;
    lockedUntil.current = timeStamp + (later ? SELECT_DELAY : 0) + TAP_LOCK;
    now();
    if (later) timer.current = window.setTimeout(later, SELECT_DELAY);
  };
}
