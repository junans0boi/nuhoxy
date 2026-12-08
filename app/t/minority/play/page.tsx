import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MinorityPlayer } from "@/components/minority/MinorityPlayer";
import { isLaunched } from "@/lib/launch";

const METADATA: Metadata = {
  title: "소수파 밸런스게임",
  robots: { index: false },
  alternates: { canonical: "/t/minority" },
};

/** 열리기 전에는 제목·설명을 404 화면에 싣지 않는다(lib/launch.ts). */
export function generateMetadata(): Metadata {
  return isLaunched("minority") ? METADATA : {};
}

/** 진행 화면에는 광고가 없다(D25). */
export default function MinorityPlayPage() {
  if (!isLaunched("minority")) notFound();
  return <MinorityPlayer />;
}
