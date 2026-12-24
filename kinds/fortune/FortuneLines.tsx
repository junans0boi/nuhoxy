"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { useResultView } from "@/components/result/useResultView";
import { SHEET } from "@/components/ui";
import { claimLines, type LineCounts, parseLines, readLines, showMine } from "@/lib/fortune/lines";
import { parseSaved, readSaved } from "@/lib/play/saved";
import { subscribe } from "@/lib/play/store";
import { BirthForm, type FortuneFormProps } from "./BirthForm";

const LINES_ID = "fortune-lines";
const NEXT_ID = "fortune-next";

const useLines = (slug: string, resultKey: string, counts: LineCounts) =>
  parseLines(useSyncExternalStore(subscribe, () => readLines(slug, resultKey), () => null), counts);

/**
 * 돈, 일, 연애 한 줄씩. 이 탭에서 생일을 넣은 사람에게만 나온다.
 * 링크로 온 사람에게는 아무것도 그리지 않는다. 주소에는 총운만 있어 나머지는 알 수도 없다.
 */
export function FortuneLines({
  slug,
  resultKey,
  counts,
  money,
  work,
  love,
}: {
  slug: string;
  resultKey: string;
  counts: LineCounts;
  money: readonly string[];
  work: readonly string[];
  love: readonly string[];
}) {
  const drawn = useLines(slug, resultKey, counts);

  // 여러 생일을 넣어 본 뒤 뒤로 가도 앞의 결과가 "친구가 받은 결과"로 바뀌지 않는다. 그려지기 전에 끝나 깜빡이지 않는다.
  useLayoutEffect(() => claimLines(slug, resultKey), [slug, resultKey]);

  if (!drawn) return null;
  const alsoMine = drawn.friend && parseSaved(readSaved()).some((entry) => entry.slug === slug && entry.key === resultKey);
  return (
    <section id={LINES_ID} tabIndex={-1} aria-label="돈, 일, 연애" className="mt-2.5">
      {drawn.friend && (
        <p className="mt-5 mb-3 text-center font-bold text-balance">
          {alsoMine ? "친구도 총운이 나랑 똑같이 나왔어요. 나머지는 이래요." : "친구 생일로 본 운세예요."}
        </p>
      )}
      {alsoMine && (
        <p className="mb-2 text-center">
          <button
            type="button"
            onClick={() => {
              showMine(slug, resultKey);
              showLines();
            }}
            className="inline-flex min-h-11 items-center px-2 font-bold underline underline-offset-4"
          >
            내 운세로 돌아가기
          </button>
        </p>
      )}
      <dl className={`${SHEET} divide-y divide-line px-4`}>
        {[
          ["돈", money[drawn.money]],
          ["일", work[drawn.work]],
          ["연애", love[drawn.love]],
        ].map(([name, text]) => (
          <div key={name} className="flex gap-3 py-3.5 leading-[1.5]">
            <dt className="w-9 flex-none pt-px text-[0.9375rem] font-bold text-muted">{name}</dt>
            <dd className="min-w-0 font-bold">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** 총운이 똑같이 나오면 화면이 그대로다. 바뀐 돈, 일, 연애로 데려간다. 이 탭에 내 것이 없으면 생일 칸으로 간다. */
function showLines() {
  window.requestAnimationFrame(() => {
    const lines = document.getElementById(LINES_ID) ?? document.getElementById(NEXT_ID);
    lines?.scrollIntoView({ block: "center" });
    lines?.focus({ preventScroll: true });
  });
}

/** 결과 아래의 생일 칸. 이 기기에서 본 사람에게만 나온다. 새 탭으로 열어 돈, 일, 연애가 없으면 내 생일부터 받는다. */
export function NextBirth({ resultKey, form }: { resultKey: string; form: FortuneFormProps }) {
  const drawn = useLines(form.slug, resultKey, form.lines);
  const { own } = useResultView(form.slug, resultKey);
  if (!drawn && !own) return null;
  return (
    <section id={NEXT_ID} tabIndex={-1} className="mt-9 outline-none">
      <h2 className="font-title mb-3 px-1 text-[1.375rem]">{!drawn ? "돈, 일, 연애도 보기" : drawn.friend ? "다른 친구도 봐 주기" : "친구 생일도 넣어 보기"}</h2>
      <div className={`${SHEET} p-4`}>
        <BirthForm {...form} friend={drawn !== null} currentKey={resultKey} onSame={showLines} />
      </div>
    </section>
  );
}
