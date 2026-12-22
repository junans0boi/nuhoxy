"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui";
import { parseAnswers, readAnswers, subscribe } from "@/lib/play/store";

/**
 * 소개 화면의 시작 버튼. 이 탭에서 풀다 나갔으면 몇 번부터 이어지는지 적는다.
 * @param counts 문항마다의 보기 수. usePlay를 쓰지 않는 형식이면 빈 배열
 */
export function StartLink({ slug, counts }: { slug: string; counts: readonly number[] }) {
  const answered = parseAnswers(useSyncExternalStore(subscribe, () => readAnswers(slug), () => null), counts).length;
  return (
    <Link href={`/t/${slug}/play`} className={buttonClass("ink")}>
      {answered > 0 && answered < counts.length ? `${answered + 1}번부터 이어 하기` : "시작하기"}
    </Link>
  );
}
