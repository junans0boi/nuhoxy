import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "소개",
  description: "사이트와 운영자 소개",
  path: "/about",
  image: "/opengraph-image",
});

export default function AboutPage() {
  return (
    <PolicyPage title="소개">
      <p>
        여기는 가볍게 해 보고 친구에게 보내는 테스트를 모은 사이트, {SITE_NAME}입니다. 로그인도 앱 설치도 없습니다.
      </p>
      <p>
        테스트 결과는 재미를 위한 것이며 의학적·심리학적 진단이 아닙니다. 문항과 결과 문구는 직접
        작성합니다.
      </p>

      <h2>운영자</h2>
      <p>
        개인 {OPERATOR.name}이 운영합니다. {OPERATOR.brand}는 운영 브랜드 이름이며 등록된 법인이 아닙니다.
      </p>
      <ul>
        <li>
          홈페이지: <a href={`https://${OPERATOR.homepage}`}>{OPERATOR.homepage}</a>
        </li>
        <li>
          이메일: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
        </li>
      </ul>

      <h2>비용</h2>
      <p>이용료는 없습니다. 운영을 위해 일부 화면에 광고를 게재할 수 있습니다.</p>
    </PolicyPage>
  );
}
