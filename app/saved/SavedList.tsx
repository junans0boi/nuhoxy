"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Evidence } from "@/components/case/Evidence";
import { Stamp } from "@/components/case/Stamp";
import { buttonClass, COLUMN, TEXT_BUTTON } from "@/components/ui";
import { type TopicKey, TOPICS } from "@/lib/content/topics";
import { showMine } from "@/lib/fortune/lines";
import { clearSaved, lookUp, parseSaved, readSaved, removeSaved, restoreSaved, type SavedResult, subscribeSaved } from "@/lib/play/saved";
import { fitScore, type ScoreRange, scoreLabel } from "@/lib/play/exam";
import { encodeSavedLink, importSavedLink, type Known } from "@/lib/play/saved-link";
import { canKeep } from "@/lib/play/storage";
import { copyText } from "@/lib/share/clipboard";

/** 콘텐츠 slug → 제목, 주제, 사건 번호(label)와 결과(key → 보여 줄 칸). pick은 친구 맞히기, exam은 모의고사 등급의 점수 범위 */
export type Catalog = Record<
  string,
  { title: string; topic: TopicKey; label?: string; pick?: boolean; results: Record<string, { title: string; exam?: ScoreRange }> }
>;

const formatDate = (date: string) => date.split("-").map(Number).join(". ");

/** 보관함 링크를 열었을 때 알리는 말 */
function importMessage(result: { found: number; added: number } | null): string {
  if (!result || result.found === 0) return "링크에서 가져올 결과를 찾지 못했어요.";
  return result.added > 0 ? `${result.added}개를 가져왔어요.` : "이미 다 있어요.";
}

/** 링크를 열자마자 # 뒤를 지워 새로고침하거나 주소를 옮겨 적어도 다시 들어오지 않게 한다. */
function takeLink(known: Known): string | null {
  const text = window.location.hash.slice(1);
  if (!text) return null;
  const result = importSavedLink(text, known);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return importMessage(result);
}

export function SavedList({ catalog }: { catalog: Catalog }) {
  // 서버와 첫 그림에서는 undefined다. 비어 있다고 잘못 보여 주지 않게 아무것도 그리지 않는다.
  const raw = useSyncExternalStore<string | null | undefined>(subscribeSaved, readSaved, () => undefined);
  const [undo, setUndo] = useState<{ message: string; before: string | null; after: string | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // 다른 브라우저에서 복사한 보관함 링크로 들어왔으면 합친다. 이 화면에서 링크를 또 열 때도.
  useEffect(() => {
    const known: Known = (slug, key) => {
      const item = lookUp(catalog, slug);
      const result = item && lookUp(item.results, key);
      return result && { pick: item.pick, range: result.exam };
    };
    const take = () => {
      const message = takeLink(known);
      if (message) {
        setUndo(null);
        setNotice(message);
      }
    };
    take();
    window.addEventListener("hashchange", take);
    return () => window.removeEventListener("hashchange", take);
  }, [catalog]);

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
    setNotice(null);
    setUndo({ message, before, after: readSaved() });
  }

  return (
    <div className={`${COLUMN} pt-4 pb-12 lg:pt-8`}>
      <h1 ref={heading} tabIndex={-1} className="font-title text-[1.75rem] lg:text-[2.25rem]">
        보관함
      </h1>

      {raw !== undefined && entries.length === 0 && (
        <div className="mt-4 pt-9 text-center">
          <Stamp>기록 없음</Stamp>
          <p className="font-title mt-5 text-[1.375rem]">보관함이 비어 있어요</p>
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
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
            <p className="leading-[1.5] text-muted">
              {canKeep() ? "이 브라우저에만 남아 있어요." : "저장이 막힌 브라우저라 창을 닫으면 사라져요."}
            </p>
            <button type="button" onClick={() => remove("모두 지웠어요.", clearSaved)} className={`${TEXT_BUTTON} flex-none`}>
              모두 지우기
            </button>
          </div>
          <ul className="mt-3 border-t border-line">
            {entries.map(({ slug, key, date, scored, byFriend, item, result }) => (
              <li key={`${slug}/${key}/${byFriend ?? false}`} className="relative border-b border-line py-4">
                <div className="flex items-center gap-4">
                  <span className="w-[5.5rem] flex-none rounded-[14px] px-2.5 py-2.5" style={{ backgroundColor: TOPICS[item.topic].fill }}>
                    <Evidence of={slug} className="w-full" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap gap-x-2 text-sm leading-[1.5] text-muted tabular-nums">
                      {item.label && <span>{item.label}</span>}
                      <span>{item.title}</span>
                    </p>
                    <h2 className="font-title mt-1 text-[1.375rem]">{result.title}</h2>
                    {scored && <p className="mt-1 text-sm leading-[1.4] font-bold">{scored}</p>}
                    {item.pick && (
                      <p className="mt-1 text-sm leading-[1.4] font-bold">{byFriend ? "친구가 내 답을 맞힌 결과" : "내가 친구 답을 맞힌 결과"}</p>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2">
                  <time dateTime={date} className="mr-auto text-[0.8125rem] font-semibold text-muted tabular-nums">
                    {formatDate(date)}
                  </time>
                  {/* 넓혀 둔 링크 자리 위에 놓여야 눌린다. */}
                  <button
                    type="button"
                    onClick={() => remove(`${result.title} 결과를 지웠어요.`, () => removeSaved({ slug, key, byFriend }))}
                    aria-label={`${item.title}의 ${result.title} 결과 지우기`}
                    className={`${TEXT_BUTTON} relative z-10 min-h-12 px-3 text-[0.9375rem]!`}
                  >
                    지우기
                  </button>
                  <Link
                    href={`/t/${slug}/r/${key}${item.pick ? `?by=${byFriend ? "friend" : "me"}` : ""}`}
                    // 총운이 같은 친구의 운세를 마지막으로 봤더라도 보관함에서는 내 운세를 연다.
                    onClick={() => showMine(slug, key)}
                    aria-label={`결과 보기: ${item.title}, ${result.title}`}
                    className={`${buttonClass("key", "sm")} after:absolute after:inset-0 after:content-['']`}
                  >
                    결과 보기
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <CopySavedLink entries={entries} raw={raw ?? null} />
        </>
      )}

      {/* 되돌린 뒤나 다른 곳에서 목록이 바뀐 뒤에는 옛 목록으로 덮지 않는다. */}
      <div role="status" className="sticky bottom-4 z-20 mt-4">
        {notice && !undo && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-ink py-1.5 pr-3 pl-4 text-paper">
            <p className="font-bold">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-auto min-h-11 flex-none px-2 font-bold underline underline-offset-4 focus-visible:outline-paper focus-visible:-outline-offset-4"
            >
              닫기
            </button>
          </div>
        )}
        {undo && undo.after === raw && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-ink py-1.5 pr-3 pl-4 text-paper">
            <p className="font-bold">{undo.message}</p>
            <button
              type="button"
              autoFocus
              onClick={() => {
                restoreSaved(undo.before);
                setUndo(null);
                heading.current?.focus();
              }}
              className="ml-auto min-h-11 flex-none px-2 font-bold underline underline-offset-4 focus-visible:outline-paper focus-visible:-outline-offset-4"
            >
              되돌리기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** 보이는 목록 전체를 담은 링크를 복사한다. 복사가 막힌 브라우저는 주소를 보여 주고 직접 고르게 한다. */
function CopySavedLink({ entries, raw }: { entries: readonly SavedResult[]; raw: string | null }) {
  // 복사한 뒤 목록이 바뀌면 앞의 안내를 거둔다.
  const [copied, setCopied] = useState<{ raw: string | null; url: string; manual: boolean } | null>(null);
  const shown = copied?.raw === raw ? copied : null;

  async function copy() {
    const url = new URL(`/saved#${encodeSavedLink(entries)}`, window.location.origin).href;
    setCopied({ raw, url, manual: !(await copyText(url)) });
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={copy} className={buttonClass("key")}>
        내 보관함 링크 복사
      </button>
      <p className="mt-2.5 text-center text-sm leading-normal text-balance text-muted">
        카톡 나와의 채팅에 보내 두면 다른 브라우저에서도 이어서 볼 수 있어요.
      </p>
      {/* 비어 있어도 접근성 트리에 있어야 글이 들어올 때 읽힌다. */}
      <p aria-live="polite" className="mt-2.5 text-center leading-[1.45] font-bold text-balance empty:mt-0">
        {shown && (shown.manual ? "아래 주소를 길게 눌러 복사해 주세요." : "복사했어요. 나와의 채팅에 붙여 넣어 주세요.")}
      </p>
      {shown?.manual && (
        <input
          readOnly
          aria-label="내 보관함 링크"
          value={shown.url}
          ref={selectAll}
          onFocus={(event) => event.target.select()}
          className="mt-2 min-h-12 w-full rounded-[14px] border-[1.5px] border-muted bg-paper px-3.5 text-base text-ink"
        />
      )}
    </div>
  );
}

/** 렌더 때마다 새로 만들지 않아 칸이 처음 나타날 때 한 번만 불린다. */
const selectAll = (input: HTMLInputElement | null) => input?.select();
