import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "이용약관",
  description: "너혹시 이용약관",
  path: "/terms",
  image: "/opengraph-image",
});

export default function TermsPage() {
  return (
    <PolicyPage title="이용약관">
      <h2>1. 서비스</h2>
      <p>
        {SITE_NAME}는 개인 {OPERATOR.name}({OPERATOR.brand}, 법인이 아닌 운영 브랜드)이 무료로 제공하는 오락
        서비스입니다. 이용하면 이 약관에 동의한 것으로 봅니다.
      </p>

      <h2>2. 결과의 성격</h2>
      <p>
        테스트, 게임, 운세의 결과는 재미를 위한 것이며 진단·상담·예측이 아닙니다. 중요한 결정의 근거로 쓰지 마세요.
      </p>

      <h2>3. 금지하는 행위</h2>
      <ul>
        <li>욕설, 비방, 혐오, 음란한 내용이나 특정인을 괴롭히는 편지 작성</li>
        <li>다른 사람의 개인정보를 동의 없이 적는 행위</li>
        <li>광고·홍보 목적의 작성, 자동화 도구를 이용한 대량 요청이나 제한 우회</li>
        <li>서비스의 정상적인 운영을 방해하는 행위, 법령을 어기는 행위</li>
      </ul>

      <h2>4. 이용자가 작성한 내용</h2>
      <p>
        작성한 내용의 책임은 작성자에게 있습니다. 운영자는 신고되었거나 이 약관을 어긴 내용을 알리지 않고 숨기거나
        삭제할 수 있습니다.
      </p>

      <h2>5. 트리 편지</h2>
      <ul>
        <li>편지는 2026년 12월 25일 0시(한국 시간)에 공개되며, 그때부터 새로 만들거나 고칠 수 없습니다.</li>
        <li>2027년 1월 31일(한국 시간) 이후 트리와 편지는 삭제되며 복구할 수 없습니다.</li>
        <li>
          비공개 열람 링크를 아는 사람은 누구나 편지를 볼 수 있습니다. 링크는 직접 보관해야 하며, 잃어버리면 다시
          발급할 수 없습니다.
        </li>
      </ul>

      <h2>6. 변경, 중단, 책임</h2>
      <p>
        서비스는 사정에 따라 바뀌거나 중단될 수 있습니다. 무료로 제공하는 서비스이므로, 운영자의 고의나 중대한 과실이
        없는 한 법령이 허용하는 범위에서 이용 중 생긴 손해에 책임지지 않습니다.
      </p>

      <h2>7. 권리</h2>
      <p>
        사이트의 문구와 디자인의 권리는 운영자에게 있습니다. 직접 저장한 결과 카드는 개인적인 공유에 자유롭게 쓸 수
        있습니다.
      </p>

      <h2>8. 문의</h2>
      <p>
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
      </p>
      <p>시행일: 2026년 12월 8일</p>
    </PolicyPage>
  );
}
