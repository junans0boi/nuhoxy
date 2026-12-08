import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FortuneView } from "@/components/fortune/FortuneView";
import { isLaunched } from "@/lib/launch";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_NAME } from "@/lib/site";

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
    <main className="mx-auto flex min-h-[80dvh] max-w-md flex-col px-5 py-6 [word-break:keep-all]">
      <Link href="/" className="mb-2 inline-flex min-h-11 items-center self-start text-sm text-text-muted">
        ← {SITE_NAME}
      </Link>
      <FortuneView />
    </main>
  );
}
