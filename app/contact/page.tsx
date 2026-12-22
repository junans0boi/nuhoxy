import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "문의",
  description: "오류 제보와 제안을 받는 곳",
  path: "/contact",
  image: "/opengraph-image",
});

export default function ContactPage() {
  return (
    <PolicyPage title="문의">
      <p>오류 제보, 불쾌한 내용 신고, 제안은 아래 메일로 보내 주세요.</p>
      <p>
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
      </p>
      <p>오류라면 어떤 테스트의 몇 번째 문항이었는지, 어떤 앱에서 열었는지 적어 주시면 빨리 고칠 수 있습니다.</p>
      <p>개인이 운영하므로 답변에 며칠 걸릴 수 있습니다.</p>
    </PolicyPage>
  );
}
