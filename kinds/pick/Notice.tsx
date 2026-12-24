"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { buttonClass, COLUMN, SHEET } from "@/components/ui";
import { decodeSheet } from "@/lib/pick/code";
import { sheetPath } from "@/lib/pick/flow";
import type { PickData, Stages } from "./state";

/** 문항으로 가지 않고 한 마디와 다음 할 일만 있는 화면 */
function Notice({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-8">
      <SiteHeader />
      <main className={COLUMN}>
        <div className={`${SHEET} mt-4 px-5 pt-6 pb-6`}>
          <h1 className="font-title text-[1.75rem]">{title}</h1>
          <p className="mt-2 mb-6 text-[1.0625rem] leading-[1.5] text-muted">{text}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

/** 코드가 비었거나, 깨졌거나, 문항이 바뀌기 전의 것이다. */
export function BrokenNotice({ item }: { item: PickData }) {
  return (
    <Notice
      title="친구 문제를 못 찾았어요"
      text="링크가 중간에 잘렸거나 오래된 문제예요. 내가 먼저 문제를 내도 돼요."
    >
      <Link href={`/t/${item.slug}/play`} className={buttonClass("ink")}>
        나도 해 보기
      </Link>
    </Notice>
  );
}

/** 이 기기에서 이미 맞힌 문제를 다시 열었다. 답을 아는 채로 또 맞히지 않게 한다. */
export function DoneNotice({ item, results, code }: { item: PickData; results: Stages; code: string }) {
  const sheet = decodeSheet(code, item.version);
  if (!sheet) return <BrokenNotice item={item} />;
  return (
    <Notice title="이미 맞혀 본 문제예요" text="채점표를 다시 보거나, 이번엔 내가 문제를 내 보세요.">
      <Link href={sheetPath(item.slug, results, sheet, item.version)} className={buttonClass("ink")}>
        채점표 보기
      </Link>
      <Link href={`/t/${item.slug}/play`} className={`${buttonClass("key")} mt-3`}>
        나도 문제 내기
      </Link>
    </Notice>
  );
}
