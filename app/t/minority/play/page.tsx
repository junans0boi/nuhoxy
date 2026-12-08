import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MinorityPlayer } from "@/components/minority/MinorityPlayer";
import { isLaunched } from "@/lib/launch";

export const metadata: Metadata = {
  title: "소수파 밸런스게임",
  robots: { index: false },
  alternates: { canonical: "/t/minority" },
};

/** 진행 화면에는 광고가 없다(D25). */
export default function MinorityPlayPage() {
  if (!isLaunched("minority")) notFound();
  return <MinorityPlayer />;
}
