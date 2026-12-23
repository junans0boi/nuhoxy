import type { Metadata } from "next";
import { SiteFrame } from "@/components/SiteFrame";
import { getItems } from "@/lib/content/registry";
import { pageMetadata } from "@/lib/share/metadata";
import { FeedbackForm } from "./FeedbackForm";

export const metadata: Metadata = {
  ...pageMetadata({ title: "의견 보내기", description: "새 테스트 제안, 고칠 점, 하고 싶은 말", path: "/feedback", image: "/opengraph-image" }),
  robots: { index: false },
};

/** 어느 테스트에서 왔는지(?from=)는 브라우저가 읽는다. 이름을 보여 주려고 slug → 제목만 넘긴다. */
export default function FeedbackPage() {
  const titles = Object.fromEntries(getItems().map((item) => [item.slug, item.title]));
  return (
    <SiteFrame>
      <FeedbackForm titles={titles} />
    </SiteFrame>
  );
}
