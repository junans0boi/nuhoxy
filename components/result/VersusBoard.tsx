"use client";

import { useSyncExternalStore } from "react";
import { Face } from "@/components/Face";
import { NOTE_HEADING } from "@/components/result/ResultNote";
import { useResultView } from "@/components/result/useResultView";
import { ShareActions } from "@/components/ShareActions";
import { COLUMN } from "@/components/ui";
import { versusSpec } from "@/lib/card/versus";
import { COLORS, type ItemKind } from "@/lib/content/types";
import { subscribe } from "@/lib/play/store";
import { compareResults, parseVersus, readVersus, resultLink, type VersusResult } from "@/lib/play/versus";

/**
 * 친구의 대결 링크로 와서 방금 끝낸 사람에게, 결과 화면 맨 위에 두 결과를 한 장으로 보여 준다.
 * 이 탭에서 끝낸 결과일 때만 나온다(보관함에서 연 옛 결과, 링크로 온 사람에게는 없다). 서버는 그리지 않는다.
 * 이 한 장도 그림으로 저장할 수 있고, 그림을 공유 창으로 넘기면 내 결과의 새 대결 링크가 같이 간다.
 */
export function VersusBoard({
  slug,
  kind,
  resultKey,
  eyebrow,
  results,
}: {
  slug: string;
  kind: ItemKind;
  resultKey: string;
  /** 콘텐츠 제목 */
  eyebrow: string;
  results: readonly VersusResult[];
}) {
  const { own } = useResultView(slug, resultKey);
  const stored = useSyncExternalStore(subscribe, () => readVersus(slug), () => null);
  const friend = parseVersus(stored, kind, results.map(({ key }) => key));
  const versus = own && !own.savedOn && !own.friend && friend ? compareResults(kind, results, resultKey, friend) : null;
  if (!versus) return null;

  const sides = [
    { who: "나", result: versus.me },
    { who: "친구", result: versus.friend },
  ];
  return (
    <section aria-labelledby="versus-title" className={`${COLUMN} pt-1 pb-6`}>
      <div className="sticker-box rounded-[18px] border-[3px] border-ink bg-paper px-3.5 pt-3 pb-4 text-center">
        <p className={NOTE_HEADING}>친구랑 붙어 봤다</p>
        <h2 id="versus-title" className="font-title mt-0.5 text-[1.75rem] leading-[1.15] text-balance">
          {versus.headline}
        </h2>
        {/* 글자를 키워 칸이 좁아지면 위아래로 놓인다. */}
        <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2.5">
          {sides.map(({ who, result }) => (
            <li key={who} className="rounded-[14px] border-2 border-ink px-2 pt-3 pb-3" style={{ backgroundColor: COLORS[result.color] }}>
              <Face face={result.face} className="sticker mx-auto w-[min(112px,28vw)]" />
              <p className="mt-2 text-sm font-extrabold">{who}</p>
              <p className="leading-[1.3] font-extrabold text-balance">{result.title}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-bold text-balance">{versus.line}</p>
        <div className="mt-3">
          <ShareActions
            slug={slug}
            card={versusSpec(eyebrow, versus)}
            // 이 그림을 공유 창으로 넘기면 같이 가는 링크. 받은 친구는 내 결과와 붙는다.
            shareUrl={resultLink(slug, kind, resultKey)}
            shareText={`나는 ‘${versus.me.title}’ 나왔어. 너는?`}
            saveLabel="이 한 장 저장"
            fileName={`${slug}-${resultKey}-vs-${versus.friend.key}`}
            storyHint={false}
            send={false}
          />
        </div>
      </div>
    </section>
  );
}
