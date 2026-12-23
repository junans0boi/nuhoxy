"use client";

import { useSyncExternalStore } from "react";
import { fitScore, parseScore, type ScoreRange } from "@/lib/play/exam";
import { readSaved, subscribeSaved } from "@/lib/play/saved";
import { type OwnResult, ownResult, readOutcome } from "@/lib/play/store";
import { VERSUS_PARAM } from "@/lib/play/versus";

const subscribeNever = () => () => {};

/** 주소의 쿼리 값. useSearchParams와 달리 Suspense가 필요 없어 결과 글이 미리 만든 화면에 남는다. */
export const useQuery = (name: string) =>
  useSyncExternalStore(subscribeNever, () => new URLSearchParams(window.location.search).get(name), () => null);

export interface ResultView {
  /** 이 기기에서 나온 결과면 그 정보. 서버와 첫 그림, 링크로 온 사람에게는 null */
  own: OwnResult | null;
  /** 모의고사에서 맞힌 개수. 내 것이거나 링크를 보낸 친구의 것 */
  score: number | undefined;
  /** 친구가 내 생일로 봐 주고 보낸 운세 링크(?for=you) */
  forYou: boolean;
}

/** 지금 보는 결과가 누구의 것인지 */
export function useResultView(slug: string, key: string, exam?: ScoreRange): ResultView {
  const outcome = useSyncExternalStore(subscribeSaved, () => readOutcome(slug), () => null);
  const saved = useSyncExternalStore(subscribeSaved, readSaved, () => null);
  const n = useQuery("n");
  const to = useQuery("for");
  // 친구가 보낸 대결 링크(?vs=이 결과)는 내 보관함에 같은 결과가 있어도 친구 것이다(lib/play/versus.ts). 모의고사에는 붙지 않는다.
  const vs = useQuery(VERSUS_PARAM);
  const challenged = !exam && vs === key;

  const found = challenged ? null : ownResult(slug, key, outcome, saved);
  const linked = exam && parseScore(n, exam);
  const mine = exam && fitScore(found?.score, exam);
  // 등급이 같아도 링크의 개수가 내 개수와 다르면 친구가 보낸 것이다. 방문을 세는 isOwn과 같은 규칙이다.
  const own = linked !== undefined && linked !== mine ? null : found;
  return { own, score: own ? mine : linked, forYou: !own && to === "you" };
}
