import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MinorityResult } from "@/components/minority/MinorityResult";
import { isLaunched } from "@/lib/launch";

const METADATA: Metadata = {
  title: "내 소수파 지수",
  robots: { index: false },
  alternates: { canonical: "/t/minority" },
};

/** 열리기 전에는 제목·설명을 404 화면에 싣지 않는다(lib/launch.ts). */
export function generateMetadata(): Metadata {
  return isLaunched("minority") ? METADATA : {};
}

export default function MinorityResultPage() {
  if (!isLaunched("minority")) notFound();
  return (
    <main className="mx-auto min-h-[80dvh] max-w-md px-5 py-6 [word-break:keep-all]">
      <MinorityResult />
      <Link href="/" className="mt-6 flex min-h-12 items-center justify-center text-sm text-text-muted underline">
        다른 테스트 보러 가기
      </Link>
    </main>
  );
}
