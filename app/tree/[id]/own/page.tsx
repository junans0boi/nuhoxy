import type { Metadata } from "next";
import { OwnerPage } from "@/components/tree/OwnerPage";

export const metadata: Metadata = {
  title: "내 트리",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // 비공개 키는 주소 조각에 있어 서버에 오지 않는다. 서버에서는 아무 데이터도 읽지 않는다.
  return <OwnerPage treeId={encodeURIComponent(id)} />;
}
