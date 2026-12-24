"use client";

import { useSyncExternalStore } from "react";
import { useResultView } from "@/components/result/useResultView";
import { VersusSides } from "@/components/result/VersusSides";
import { ShareActions } from "@/components/ShareActions";
import { COLUMN, SHEET } from "@/components/ui";
import { type VersusExtra, versusSpec } from "@/lib/card/versus";
import type { ItemKind } from "@/lib/content/types";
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
  extra,
  results,
}: {
  slug: string;
  kind: ItemKind;
  resultKey: string;
  /** 콘텐츠 제목 */
  eyebrow: string;
  /** 저장하는 한 장에 더 넣을 혐의, 주제, 사건 번호 */
  extra: VersusExtra;
  results: readonly VersusResult[];
}) {
  const { own } = useResultView(slug, resultKey);
  const stored = useSyncExternalStore(subscribe, () => readVersus(slug), () => null);
  const friend = parseVersus(stored, kind, results.map(({ key }) => key));
  const versus = own && !own.savedOn && !own.friend && friend ? compareResults(kind, results, resultKey, friend) : null;
  if (!versus) return null;

  return (
    <section aria-labelledby="versus-title" className={`${COLUMN} pt-1 pb-4`}>
      <div className={`${SHEET} p-4`}>
        <p className="text-sm font-bold text-muted">친구랑 붙어 봤다</p>
        <h2 id="versus-title" className="font-title mt-0.5 text-[1.625rem]">
          {versus.headline}
        </h2>
        <div className="mt-3">
          <VersusSides me={versus.me.title} friend={versus.friend.title} />
        </div>
        <p className="mt-3 text-[0.9375rem] font-bold">{versus.line}</p>
        <div className="mt-3">
          <ShareActions
            slug={slug}
            card={versusSpec(eyebrow, versus, extra)}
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
