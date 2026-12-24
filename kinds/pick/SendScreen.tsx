"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { buttonClass, COLUMN, SHEET } from "@/components/ui";
import type { Quiz } from "@/lib/pick/code";
import { clearAnswers } from "@/lib/play/store";
import { SendLink } from "@/components/SendLink";
import type { PickData } from "./state";

/** 내가 낸 문제. 막 고른 뒤에도, 대화방에서 내 링크를 다시 눌렀을 때도 이 화면이다. */
export function SendScreen({ item, quiz, code }: { item: PickData; quiz: Quiz; code: string }) {
  const path = `/t/${item.slug}/play?p=${code}`;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <div className="min-h-dvh pb-10">
      <SiteHeader />
      <main className={COLUMN}>
        <div className={`${SHEET} mt-1 px-5 pt-5 pb-6`}>
          <h1 ref={heading} tabIndex={-1} className="font-title text-[1.875rem]">
            친구에게 문제 내기
          </h1>
          <p className="mt-2 mb-5 leading-[1.5] text-muted">내 답 5개로 문제를 만들었어요. 친구가 맞히면 채점표를 돌려줄 거예요.</p>
          <SendLink slug={item.slug} path={path} text={item.shareText} label="친구에게 보내기" />
        </div>
        <section className={`${SHEET} mt-4 px-5 py-5 leading-[1.45]`}>
          <h2 className="text-lg font-extrabold tracking-[-0.03em]">내가 고른 답</h2>
          <dl>
            {item.questions.map((question, i) => (
              <div key={question.text} className="mt-3 border-t border-line pt-3">
                <dt className="text-sm text-muted">{question.text}</dt>
                <dd className="font-bold">{quiz.picks[i] === 0 ? question.a : question.b}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="mt-5 flex flex-wrap gap-3">
          <Link href={`/t/${item.slug}/play`} onClick={() => clearAnswers(item.slug)} className={`${buttonClass("key", "sm")} flex-auto`}>
            다시 고르기
          </Link>
          <Link
            href={`${path}&here=1`}
            onClick={() => {
              // 앞서 맞힌 친구의 답이 남아 있으면 정답이 보인다.
              clearAnswers(`${item.slug}:${code}`);
              clearAnswers(`${item.slug}:${code}:own`);
            }}
            className={`${buttonClass("key", "sm")} flex-auto`}
          >
            옆 친구가 이 폰으로 맞히기
          </Link>
        </p>
      </main>
    </div>
  );
}
