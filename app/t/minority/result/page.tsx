import type { Metadata } from "next";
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
    <main className="min-h-[80dvh] [word-break:keep-all]">
      <MinorityResult />
    </main>
  );
}
