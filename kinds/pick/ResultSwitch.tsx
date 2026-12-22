"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { buttonClass } from "@/components/ui";
import { countHits, decodeSheet } from "@/lib/pick/code";
import { sheetFor } from "@/lib/pick/flow";
import { stageFor } from "@/lib/content/score";
import { SheetPanel } from "./SheetPanel";
import { type PickData, type Stages, useDevice } from "./state";

/** 채점표 링크이거나 보관함에서 연 내 결과면 버튼과 채점표를 붙인다. 광고는 채점표가 없을 때만 둔다. */
export function ResultSwitch({
  item,
  results,
  resultKey,
  ad,
  children,
}: {
  item: PickData;
  results: Stages;
  resultKey: string;
  ad: React.ReactNode;
  /** 결과 글 */
  children: React.ReactNode;
}) {
  const device = useDevice(item.slug);
  const linked = useSearchParams().get("s");
  const code = linked ?? sheetFor(resultKey, results, device, item.version) ?? null;
  const sheet = decodeSheet(code, item.version);

  // 주소의 결과와 코드의 점수가 다르면 어느 쪽도 믿지 않는다.
  if (code && sheet && stageFor(results, countHits(sheet)).key === resultKey) {
    return (
      <>
        <SheetPanel item={item} results={results} sheet={sheet} code={code} />
        {children}
      </>
    );
  }

  return (
    <>
      <p className="mb-3 text-center font-bold text-balance">
        {code === null ? "친구 답을 맞히면 나오는 결과예요. 친구는 내 답을 몇 개나 맞힐까요?" : "채점표 링크가 중간에 잘렸거나 오래됐어요. 새로 한 판 해 보세요."}
      </p>
      <Link href={`/t/${item.slug}/play`} className={buttonClass("ink")}>
        나도 해 보기
      </Link>
      {children}
      {code === null && ad}
    </>
  );
}
