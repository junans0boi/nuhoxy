"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { Face } from "@/components/Face";
import { buttonClass, COLUMN, TEXT_BUTTON } from "@/components/ui";
import { COLORS, type Result } from "@/lib/content/types";
import { showMine } from "@/lib/fortune/lines";
import { clearSaved, lookUp, parseSaved, readSaved, removeSaved, restoreSaved, subscribeSaved } from "@/lib/play/saved";
import { fitScore, type ScoreRange, scoreLabel } from "@/lib/play/exam";
import { canKeep } from "@/lib/play/storage";

/** 콘텐츠 slug → 제목과 결과(key → 보여 줄 칸). pick은 친구 맞히기, exam은 모의고사 등급의 점수 범위 */
export type Catalog = Record<string, { title: string; pick?: boolean; results: Record<string, Pick<Result, "title" | "color" | "face"> & { exam?: ScoreRange }> }>;

const formatDate = (date: string) => date.split("-").map(Number).join(". ");

export function SavedList({ catalog }: { catalog: Catalog }) {
  // 서버와 첫 그림에서는 undefined다. 비어 있다고 잘못 보여 주지 않게 아무것도 그리지 않는다.
  const raw = useSyncExternalStore<string | null | undefined>(subscribeSaved, readSaved, () => undefined);
  const [undo, setUndo] = useState<{ message: string; before: string | null; after: string | null } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // 사라진 콘텐츠나 결과는 조용히 빠진다.
  const entries = parseSaved(raw ?? null).flatMap((entry) => {
    const item = lookUp(catalog, entry.slug);
    const result = item && lookUp(item.results, entry.key);
    if (!result) return [];
    // 문항이 바뀌기 전에 남은 개수는 적지 않는다.
    const score = result.exam && fitScore(entry.score, result.exam);
    return [{ ...entry, item, result, scored: result.exam && score !== undefined ? scoreLabel(result.exam.total, score) : null }];
  });

  function remove(message: string, action: () => void) {
    const before = readSaved();
    action();
    setUndo({ message, before, after: readSaved() });
  }

  return (
    <div className={`${COLUMN} pt-4 pb-12 lg:pt-8`}>
      <h1 ref={heading} tabIndex={-1} className="font-title text-[2rem] lg:text-[2.5rem]">
        보관함
      </h1>

      {raw !== undefined && entries.length === 0 && (
        <div className="py-10 text-center">
          <Face face={{ shape: "ghost", color: "sky", eyes: "side", mouth: "flat" }} className="mx-auto w-[152px]" />
          <p className="mt-4 text-lg font-extrabold">보관함이 비어 있어요</p>
          <p className="mt-2 mb-7 leading-[1.6] text-muted">
            {canKeep()
              ? "테스트를 끝내면 결과가 여기에 모여요. 인스타나 카톡 안에서 한 건 그 앱에서 열어야 보여요."
              : "이 브라우저는 저장이 막혀 있어서 창을 닫으면 결과가 사라져요. 다른 브라우저로 열면 계속 모을 수 있어요."}
          </p>
          <Link href="/" className={buttonClass("ink")}>
            테스트 고르러 가기
          </Link>
        </div>
      )}

      {entries.length > 0 && (
        <>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <p className="leading-[1.5] text-muted">
              {canKeep() ? "이 기기에만 남아 있어요." : "저장이 막힌 브라우저라 창을 닫으면 사라져요."}
            </p>
            <button type="button" onClick={() => remove("모두 지웠어요.", clearSaved)} className={`${TEXT_BUTTON} flex-none`}>
              모두 지우기
            </button>
          </div>
          <ul className="mt-3 flex flex-col gap-2.5">
            {entries.map(({ slug, key, date, scored, byFriend, item, result }) => (
              // 글자를 크게 키우면 얼굴, 글, 지우기가 차례로 아래로 내려간다.
              <li key={`${slug}/${key}/${byFriend ?? false}`} className="flex flex-wrap items-stretch rounded-[18px]" style={{ backgroundColor: COLORS[result.color] }}>
                <Link
                  href={`/t/${slug}/r/${key}${item.pick ? `?by=${byFriend ? "friend" : "me"}` : ""}`}
                  // 총운이 같은 친구의 운세를 마지막으로 봤더라도 보관함에서는 내 운세를 연다.
                  onClick={() => showMine(slug, key)}
                  className="flex min-w-0 flex-1 basis-[13rem] flex-wrap items-center gap-x-3 rounded-[18px] py-3 pl-3 focus-visible:-outline-offset-4"
                >
                  <Face face={result.face} className="w-[84px]" />
                  <span className="min-w-0 flex-1 basis-[7rem]">
                    <span className="block text-sm leading-[1.4] font-bold">{item.title}</span>
                    <span className="font-title block text-2xl">{result.title}</span>
                    {scored && (
                      <span className="mt-0.5 block text-sm leading-[1.4] font-bold">{scored}</span>
                    )}
                    {item.pick && (
                      <span className="mt-0.5 block text-sm leading-[1.4] font-bold">
                        {byFriend ? "친구가 내 답을 맞힌 결과" : "내가 친구 답을 맞힌 결과"}
                      </span>
                    )}
                    <time dateTime={date} className="mt-0.5 block text-sm leading-[1.4]">
                      {formatDate(date)}
                    </time>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => remove(`${result.title} 결과를 지웠어요.`, () => removeSaved({ slug, key, byFriend }))}
                  aria-label={`${item.title}의 ${result.title} 결과 지우기`}
                  className="ml-auto min-h-11 min-w-14 flex-none self-stretch rounded-[18px] px-3 text-sm font-bold underline-offset-4 hover:underline focus-visible:-outline-offset-4"
                >
                  지우기
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* 되돌린 뒤나 다른 곳에서 목록이 바뀐 뒤에는 옛 목록으로 덮지 않는다. */}
      <div role="status" className="sticky bottom-4 mt-4">
        {undo && undo.after === raw && (
          <div className="flex items-center justify-between gap-3 rounded-[18px] bg-ink py-1.5 pr-3 pl-[18px] text-paper">
            <p className="font-bold">{undo.message}</p>
            <button
              type="button"
              autoFocus
              onClick={() => {
                restoreSaved(undo.before);
                setUndo(null);
                heading.current?.focus();
              }}
              className="min-h-11 flex-none px-2 font-extrabold underline underline-offset-4 focus-visible:outline-paper focus-visible:-outline-offset-4"
            >
              되돌리기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
