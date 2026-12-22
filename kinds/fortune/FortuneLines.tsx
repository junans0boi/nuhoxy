"use client";

import { useSyncExternalStore } from "react";
import { parseLines, readLines } from "@/lib/fortune/lines";
import { parseOutcome, readOutcome, subscribe } from "@/lib/play/store";
import { BirthForm, type FortuneFormProps } from "./BirthForm";

/**
 * 돈, 일, 연애 한 줄씩과 친구 생일 넣기. 이 기기에서 본 사람에게만 나온다.
 * 링크로 온 사람에게는 아무것도 그리지 않는다. 주소에는 총운만 있어 나머지는 알 수도 없다.
 */
export function FortuneLines({
  resultKey,
  money,
  work,
  love,
  form,
}: {
  resultKey: string;
  money: readonly string[];
  work: readonly string[];
  love: readonly string[];
  form: FortuneFormProps;
}) {
  const { slug } = form;
  const raw = useSyncExternalStore(subscribe, () => readLines(slug, resultKey), () => null);
  const outcome = parseOutcome(useSyncExternalStore(subscribe, () => readOutcome(slug), () => null));
  const drawn = parseLines(raw, form.lines);
  if (!drawn && outcome?.key !== resultKey) return null;

  return (
    <>
      {drawn && (
        <dl className="mt-8 flex flex-col gap-2.5">
          {[
            ["돈", money[drawn.money]],
            ["일", work[drawn.work]],
            ["연애", love[drawn.love]],
          ].map(([name, text]) => (
            <div key={name} className="rounded-[18px] bg-soft px-[18px] py-4 leading-[1.5]">
              <dt className="text-sm font-extrabold">{name}</dt>
              <dd className="mt-1 font-bold">{text}</dd>
            </div>
          ))}
        </dl>
      )}
      <section className="mt-10">
        <h2 className="font-title mb-4 text-2xl">{drawn ? "친구 생일도 넣어 보기" : "돈, 일, 연애도 보기"}</h2>
        <BirthForm {...form} currentKey={resultKey} label={drawn ? "친구 생년월일 8자리" : undefined} />
      </section>
    </>
  );
}
