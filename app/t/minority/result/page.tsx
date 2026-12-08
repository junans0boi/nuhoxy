import type { Metadata } from "next";
import Link from "next/link";
import { MinorityResult } from "@/components/minority/MinorityResult";

export const metadata: Metadata = {
  title: "내 소수파 지수",
  robots: { index: false },
  alternates: { canonical: "/t/minority" },
};

export default function MinorityResultPage() {
  return (
    <main className="mx-auto min-h-[80dvh] max-w-md px-5 py-6 [word-break:keep-all]">
      <MinorityResult />
      <Link href="/" className="mt-6 flex min-h-12 items-center justify-center text-sm text-text-muted underline">
        다른 테스트 보러 가기
      </Link>
    </main>
  );
}
