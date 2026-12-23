"use client";

import { useEffect } from "react";
import { useQuery } from "@/components/result/useResultView";
import { track } from "@/lib/analytics/track";
import type { ItemKind } from "@/lib/content/types";
import { keepVersus, parseVersus, VERSUS_PARAM } from "@/lib/play/versus";

/**
 * 친구가 보낸 대결 링크(?vs=이 결과)로 온 사람에게 "친구는 ○○ 나왔대. 너는?"과 도전 한 줄을 보여 준다.
 * 친구 결과 key는 이 탭에 두어, 시작해서 끝낼 때까지 남는다. 끝내면 결과 화면 맨 위에 두 결과가 한 장으로 나온다(VersusBoard).
 * 대결 링크가 아니면 children(보통의 한마디)을 그린다.
 */
export function VersusInvite({
  slug,
  kind,
  resultKey,
  title,
  children,
}: {
  slug: string;
  kind: ItemKind;
  resultKey: string;
  /** 친구 결과 이름 */
  title: string;
  children: React.ReactNode;
}) {
  const friend = parseVersus(useQuery(VERSUS_PARAM), kind, [resultKey]);

  useEffect(() => {
    // 같은 탭에서 다시 그리거나 새로 고쳐도 한 번만 센다.
    if (friend && keepVersus(slug, friend)) track("vs_view", slug);
  }, [slug, friend]);

  if (!friend) return children;
  return (
    <div className="mb-3 text-center text-balance">
      <p className="text-lg leading-[1.4] font-extrabold">친구는 ‘{title}’ 나왔대. 너는?</p>
      <p className="mt-1 leading-[1.5] font-bold">“나보다 덜 들킬 자신 있으면 해 봐”</p>
    </div>
  );
}
