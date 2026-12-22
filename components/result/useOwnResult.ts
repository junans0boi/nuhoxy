"use client";

import { useSyncExternalStore } from "react";
import { readSaved, subscribeSaved } from "@/lib/play/saved";
import { type OwnResult, ownResult, readOutcome } from "@/lib/play/store";

/** 지금 보는 결과가 이 기기에서 나온 것이면 그 정보. 서버와 첫 그림, 링크로 온 사람에게는 null */
export function useOwnResult(slug: string, key: string): OwnResult | null {
  const outcome = useSyncExternalStore(subscribeSaved, () => readOutcome(slug), () => null);
  const saved = useSyncExternalStore(subscribeSaved, readSaved, () => null);
  return ownResult(slug, key, outcome, saved);
}
