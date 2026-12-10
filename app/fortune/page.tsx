import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FortuneView } from "@/components/fortune/FortuneView";
import { isLaunched } from "@/lib/launch";
import { pageMetadata } from "@/lib/share/metadata";

const METADATA: Metadata = pageMetadata({
  title: "2027 신년운세",
  description: "생년월일로 보는 오락용 2027 운세. 총운·돈·일·연애와 한 줄 일침.",
  path: "/fortune",
});

/** 열리기 전에는 제목·설명을 404 화면에 싣지 않는다(lib/launch.ts). */
export function generateMetadata(): Metadata {
  return isLaunched("fortune") ? METADATA : {};
}

export default function FortunePage() {
  if (!isLaunched("fortune")) notFound();
  return (
    <main className="min-h-[80dvh] [word-break:keep-all]">
      <FortuneView />
    </main>
  );
}
