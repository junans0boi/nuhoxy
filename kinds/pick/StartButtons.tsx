"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Arrow } from "@/components/case/Arrow";
import { buttonClass } from "@/components/ui";
import { lastQuiz, resumable } from "@/lib/pick/flow";
import { readResume } from "@/lib/pick/resume";
import { subscribe } from "@/lib/play/storage";
import { useDevice } from "./state";

/** 소개 화면의 버튼. 맞히다 만 친구 문제가 있으면 그것이 먼저고, 전에 낸 문제는 다시 보낼 수 있다. */
export function StartButtons({ slug, version }: { slug: string; version: number }) {
  const device = useDevice(slug);
  const resume = resumable(useSyncExternalStore(subscribe, () => readResume(slug), () => null), device, version);
  const last = lastQuiz(device, version);
  const play = `/t/${slug}/play`;

  return (
    <div className="flex flex-col gap-3">
      {resume && (
        <Link href={`${play}?${resume}`} className={buttonClass("ink")}>
          {device.quizzes.includes(new URLSearchParams(resume).get("p") ?? "") ? "옆 친구가 이어서 맞히기" : "친구 문제 이어서 맞히기"}
          <Arrow />
        </Link>
      )}
      <Link href={play} className={buttonClass(resume ? "key" : "ink")}>
        {last ? "새 문제 내기" : resume ? "내 문제 내기" : "친구에게 문제 내기"}
        {!resume && <Arrow />}
      </Link>
      {last && (
        <Link href={`${play}?p=${last}`} className={buttonClass("key")}>
          지난번에 낸 문제 다시 보내기
        </Link>
      )}
    </div>
  );
}
