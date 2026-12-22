import type { Metadata } from "next";
import { connection } from "next/server";
import { TreeCreate } from "@/components/tree/TreeCreate";
import { TreeShell, TreeTile } from "@/components/tree/ui";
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
      <TreeTile />
      <h1 className="mt-5 text-[28px] leading-[1.3] font-extrabold tracking-[-0.02em] lg:text-[34px]">
        크리스마스 트리 편지
      </h1>
      <p className="mt-3 text-[17px] leading-[1.7]">친구들이 내 트리에 편지를 달면, 12월 25일 0시에 열려요.</p>
      <ul className="mt-5 flex flex-col gap-1.5 rounded-xl bg-surface px-4 py-3.5 text-[15px] leading-[1.6] text-text-muted">
        {["로그인 없이 만들고 써요. 광고도 없어요.", "공개 전에는 나도 편지 수만 볼 수 있어요.", "트리와 편지는 2027년 1월 31일에 삭제돼요."].map(
          (line) => (
            <li key={line} className="flex gap-2">
              <span aria-hidden="true">·</span>
              {line}
            </li>
          ),
        )}
      </ul>

      {closed ? (
        <p className="mt-10 border-t border-border pt-8 font-bold">올해 트리 만들기와 편지 쓰기는 마감됐어요. 비공개 링크로 편지를 열어 보세요.</p>
      ) : (
        <TreeCreate />
      )}
    </TreeShell>
  );
}
