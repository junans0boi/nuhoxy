import type { Metadata } from "next";
import { connection } from "next/server";
import { TreeCreate } from "@/components/tree/TreeCreate";
import { TreeShell } from "@/components/tree/ui";
import { pageMetadata } from "@/lib/share/metadata";
import { treeTimes } from "@/lib/server/tree-config";

export const metadata: Metadata = pageMetadata({
  title: "크리스마스 트리 편지",
  description: "친구들이 내 트리에 편지를 달면, 12월 25일 0시에 열려요.",
  path: "/tree",
});

export default async function TreePage() {
  await connection(); // 마감 여부는 요청 시각으로 정한다.
  const closed = new Date() >= treeTimes().revealAt;

  return (
    <TreeShell>
      <p className="text-5xl" aria-hidden="true">
        🎄
      </p>
      <h1 className="mt-4 text-3xl font-extrabold">크리스마스 트리 편지</h1>
      <p className="mt-3 text-text-muted">친구들이 내 트리에 편지를 달면, 12월 25일 0시에 열려요.</p>
      <ul className="mt-4 list-disc pl-5 text-sm leading-6 text-text-muted">
        <li>로그인 없이 만들고 써요. 광고도 없어요.</li>
        <li>공개 전에는 나도 편지 수만 볼 수 있어요.</li>
        <li>트리와 편지는 2027년 1월 31일에 삭제돼요.</li>
      </ul>

      {closed ? (
        <p className="mt-8 font-bold">올해 트리 만들기와 편지 쓰기는 마감됐어요. 비공개 링크로 편지를 열어 보세요.</p>
      ) : (
        <TreeCreate />
      )}
    </TreeShell>
  );
}
