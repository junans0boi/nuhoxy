import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmojiTile } from "@/components/EmojiTile";
import { buttonClass } from "@/components/ui";
import { MINORITY_QUESTIONS } from "@/content/minority";
import { isLaunched } from "@/lib/launch";
import { MIN_VOTES } from "@/lib/minority/report";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_NAME } from "@/lib/site";

/** 홈 목록과 같은 밸런스게임 색. 이모지 칸에만 쓴다. */
const MINORITY_COLOR = "#9AD600";

const METADATA: Metadata = pageMetadata({
  title: "너 혹시 정상이야? 소수파 밸런스게임",
  description: "10문제를 고르면 나오는 소수파 지수.",
  path: "/t/minority",
});

/** 열리기 전에는 제목·설명을 404 화면에 싣지 않는다(lib/launch.ts). */
export function generateMetadata(): Metadata {
  return isLaunched("minority") ? METADATA : {};
}

export default function MinorityIntroPage() {
  if (!isLaunched("minority")) notFound();
  return (
    <main className="mx-auto min-h-[80dvh] max-w-[640px] animate-fade px-5 pt-6 pb-12 [word-break:keep-all] lg:px-0 lg:pt-10">
      <Link
        href="/"
        className="-ml-1.5 inline-flex min-h-11 items-center rounded-lg px-1.5 text-[15px] font-semibold text-text-muted transition-colors duration-[120ms] hover:text-text-primary"
      >
        ← {SITE_NAME}
      </Link>
      <div className="mt-6">
        <EmojiTile emoji="⚖️" color={MINORITY_COLOR} size={64} />
        <h1 className="mt-5 text-[28px] leading-[1.3] font-extrabold tracking-[-0.02em] lg:text-[34px]">너 혹시 정상이야?</h1>
        <p className="mt-2 text-lg font-bold">10문제면 소수파 지수 나옴</p>
        <p className="mt-4 text-[17px] leading-[1.7]">
          둘 중 하나만 골라. 다른 사람들의 투표와 비교해서 네가 얼마나 반대편인지 알려 줄게.
        </p>
        <p className="mt-5 rounded-xl bg-surface px-4 py-3 text-[15px] leading-[1.6] font-semibold text-text-muted">
          문항 <span className="tabular-nums">{MINORITY_QUESTIONS.length}</span>개 ·{" "}
          <span className="tabular-nums">{MIN_VOTES}</span>표가 모인 문항부터 비율 공개
        </p>
      </div>
      <Link href="/t/minority/play" className={`${buttonClass("primary", { size: "lg" })} mt-10`}>
        시작하기
      </Link>
      <p className="mt-4 text-[13px] leading-[1.6] text-text-muted">
        재미로 하는 게임이에요. 끝까지 고르면 답이 익명으로 집계에 저장돼요.
      </p>
    </main>
  );
}
