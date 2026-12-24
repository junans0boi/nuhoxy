"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Arrow } from "@/components/case/Arrow";
import { buttonClass } from "@/components/ui";
import { parseAnswers, readAnswers, readOutcome, subscribe } from "@/lib/play/store";

/**
 * 소개 화면의 시작 버튼. 이 탭에서 풀다 나갔으면 몇 번부터 이어지는지 적는다.
 * @param counts 문항마다의 보기 수. usePlay를 쓰지 않는 형식이면 빈 배열
 */
export function StartLink({ slug, counts }: { slug: string; counts: readonly number[] }) {
  const answered = parseAnswers(useSyncExternalStore(subscribe, () => readAnswers(slug), () => null), counts).length;
  // 다 골랐어도 결과를 안 보고 나갔으면 아직 끝난 것이 아니다.
  const finished = useSyncExternalStore(subscribe, () => readOutcome(slug) !== null, () => false) && answered === counts.length;
  return (
    <Link href={`/t/${slug}/play`} className={buttonClass("ink")}>
      {answered > 0 && !finished ? `${Math.min(answered + 1, counts.length)}번부터 이어 하기` : "테스트 시작"}
      <Arrow />
    </Link>
  );
}
