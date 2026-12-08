import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MINORITY_QUESTIONS } from "@/content/minority";
import { isLaunched } from "@/lib/launch";
import { MIN_VOTES } from "@/lib/minority/report";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_NAME } from "@/lib/site";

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
    <main className="mx-auto flex min-h-[80dvh] max-w-md flex-col px-5 py-6 [word-break:keep-all]">
      <Link href="/" className="inline-flex min-h-11 items-center self-start text-sm text-text-muted">
        ← {SITE_NAME}
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <p className="text-7xl" aria-hidden>
          ⚖️
        </p>
        <h1 className="mt-6 text-3xl leading-tight font-extrabold">너 혹시 정상이야?</h1>
        <p className="mt-3 text-lg font-bold text-accent">10문제면 소수파 지수 나옴</p>
        <p className="mt-5 leading-7 text-text-muted">
          둘 중 하나만 골라. 다른 사람들의 투표와 비교해서 네가 얼마나 반대편인지 알려 줄게.
        </p>
        <p className="mt-4 text-sm text-text-muted">
          문항 {MINORITY_QUESTIONS.length}개 · {MIN_VOTES}표가 모인 문항부터 비율 공개
        </p>
      </div>
      <Link
        href="/t/minority/play"
        className="flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-4 text-lg font-extrabold text-bg"
      >
        시작하기
      </Link>
      <p className="mt-4 text-center text-xs leading-5 text-text-muted">
        재미로 하는 게임이에요. 끝까지 고르면 답이 익명으로 집계에 저장돼요.
      </p>
    </main>
  );
}
