import type { Metadata } from "next";
import { LetterPage } from "@/components/tree/LetterPage";
import { pageMetadata } from "@/lib/share/metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "내 트리에 편지를 달아 줘",
    description: "12월 25일 0시에 열리는 크리스마스 트리 편지",
    image: "/tree/opengraph-image",
  }),
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // 서버에서는 트리 데이터를 읽지 않는다. 화면이 API로 필요한 것만 가져온다.
  return <LetterPage treeId={encodeURIComponent(id)} />;
}
