import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "이용약관",
  description: "서비스 이용 조건",
  path: "/terms",
  image: "/opengraph-image",
});

export default function TermsPage() {
  return (
    <PolicyPage title="이용약관">
      <h2>1. 서비스</h2>
      <p>
        이 사이트({SITE_NAME})는 개인 {OPERATOR.name}({OPERATOR.brand}, 법인이 아닌 운영 브랜드)이 무료로 제공하는 오락
        서비스입니다. 이용하면 이 약관에 동의한 것으로 봅니다.
      </p>

      <h2>2. 결과의 성격</h2>
      <p>
        테스트 결과는 재미를 위한 것이며 진단이나 상담이 아닙니다. 중요한 결정의 근거로 쓰지 마세요.
      </p>

      <h2>3. 금지하는 행위</h2>
      <ul>
        <li>자동화 도구로 대량 요청을 보내거나 제한을 피하는 행위</li>
        <li>서비스의 정상적인 운영을 방해하는 행위, 법령을 어기는 행위</li>
      </ul>

      <h2>4. 변경, 중단, 책임</h2>
      <p>
        서비스는 사정에 따라 바뀌거나 중단될 수 있습니다. 무료로 제공하는 서비스이므로, 운영자의 고의나 중대한 과실이
        없는 한 법령이 허용하는 범위에서 이용 중 생긴 손해에 책임지지 않습니다.
      </p>
      <p>보관함의 결과는 이용자의 브라우저에만 있어서, 지워지면 운영자가 되살릴 수 없습니다.</p>

      <h2>5. 권리</h2>
      <p>
        사이트의 문구와 디자인의 권리는 운영자에게 있습니다. 직접 저장한 결과 이미지는 개인적인 공유에 자유롭게 쓸 수
        있습니다.
      </p>

      <h2>6. 문의</h2>
      <p>
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
      </p>
      <p>시행일: 2026년 12월 22일</p>
    </PolicyPage>
  );
}
