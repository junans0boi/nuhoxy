import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "문의",
  description: "오류 제보, 신고, 개인정보 삭제 요청을 받는 곳",
  path: "/contact",
  image: "/opengraph-image",
});

export default function ContactPage() {
  return (
    <PolicyPage title="문의">
      <p>오류 제보, 불쾌한 내용 신고, 개인정보 삭제 요청, 제안은 아래 메일로 보내 주세요.</p>
      <p>
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
      </p>
      <p>
        트리 편지에 관한 문의라면 편지 링크를 함께 적어 주세요. 비공개 열람 링크(<code>#k=</code>가 붙은 주소)는 보내지
        마세요.
      </p>
      <p>개인이 운영하므로 답변에 며칠 걸릴 수 있습니다.</p>
    </PolicyPage>
  );
}
