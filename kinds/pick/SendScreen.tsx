"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Face } from "@/components/Face";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { COLORS } from "@/lib/content/types";
import type { Quiz } from "@/lib/pick/code";
import { clearAnswers } from "@/lib/play/store";
import { SendLink } from "@/components/SendLink";
import type { PickData } from "./state";

const LINK = "inline-flex min-h-11 items-center font-bold underline underline-offset-4";

/** 내가 낸 문제. 막 고른 뒤에도, 대화방에서 내 링크를 다시 눌렀을 때도 이 화면이다. */
export function SendScreen({ item, quiz, code }: { item: PickData; quiz: Quiz; code: string }) {
  const path = `/t/${item.slug}/play?p=${code}`;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: COLORS[item.color] }}>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <div className={`${COLUMN} pb-7 text-center`}>
          <Face face={item.face} className="mx-auto w-[min(150px,40vw)]" />
          <h1 ref={heading} tabIndex={-1} className="font-title mt-2 text-[2.25rem]">
            친구에게 문제 내기
          </h1>
          <p className="mt-2 text-lg leading-[1.45] font-bold text-balance">
            내 답 5개로 문제를 만들었어요. 친구가 맞히면 채점표를 돌려줄 거예요.
          </p>
        </div>
        <div className="flex-1 rounded-t-[26px] bg-paper pt-6 pb-10">
          <div className={COLUMN}>
            <SendLink slug={item.slug} path={path} text={item.shareText} label="친구에게 보내기" />
            <section className="mt-6 rounded-[18px] bg-soft px-[18px] py-4 leading-[1.45]">
              <h2 className="font-extrabold">내가 고른 답</h2>
              <dl>
                {item.questions.map((question, i) => (
                  <div key={question.text} className="mt-2.5">
                    <dt className="text-sm text-muted">{question.text}</dt>
                    <dd className="font-bold">{quiz.picks[i] === 0 ? question.a : question.b}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <p className="mt-3 flex flex-wrap justify-center gap-x-6">
              <Link href={`/t/${item.slug}/play`} onClick={() => clearAnswers(item.slug)} className={LINK}>
                다시 고르기
              </Link>
              <Link
                href={`${path}&here=1`}
                onClick={() => {
                  // 앞서 맞힌 친구의 답이 남아 있으면 정답이 보인다.
                  clearAnswers(`${item.slug}:${code}`);
                  clearAnswers(`${item.slug}:${code}:own`);
                }}
                className={LINK}
              >
                옆 친구가 이 폰으로 맞히기
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
