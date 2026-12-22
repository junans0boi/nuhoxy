import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { pageMetadata } from "@/lib/share/metadata";
import { OPERATOR, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "개인정보처리방침",
  description: "이 사이트가 다루는 정보와 보관 기간",
  path: "/privacy",
  image: "/opengraph-image",
});

export default function PrivacyPage() {
  return (
    <PolicyPage title="개인정보처리방침">
      <p>
        이 사이트({SITE_NAME})는 로그인과 회원가입이 없고, 기능에 필요한 최소한의 정보만 다룹니다. 운영자는 개인{" "}
        {OPERATOR.name}({OPERATOR.brand}, 법인이 아닌 운영 브랜드)입니다.
      </p>

      <h2>수집하는 항목과 목적</h2>
      <ul>
        <li>
          방문 통계: 날짜별 방문, 시작, 완료, 저장, 공유 횟수와 유입 경로 종류. 서비스를 고치는 데 씁니다. 쿠키나
          방문자를 구별하는 값을 쓰지 않으며 합계만 저장합니다.
        </li>
        <li>
          IP 주소를 서버 비밀값으로 변환한 값(IP 해시): 통계 요청을 부풀리는 것을 막는 하루 횟수 제한에만 씁니다. IP
          주소 원문은 저장하지 않습니다.
        </li>
        <li>문의 메일: 보내신 주소와 내용. 답변에 씁니다.</li>
      </ul>

      <h2>서버에 보내지 않는 정보</h2>
      <p>
        테스트에서 고른 답은 서버로 보내지 않으며, 결과도 이용자의 기기 안에서 계산합니다. 결과마다 주소가 따로 있어서
        결과 화면을 열 때는 다른 웹페이지처럼 그 주소를 서버에 요청합니다. 방문 통계에는 어떤 테스트인지까지만 남기고
        어떤 결과인지는 남기지 않습니다.
      </p>

      <h2>브라우저에 저장하는 정보</h2>
      <p>아래 정보는 이용자의 브라우저에만 있고 서버로 보내지 않습니다.</p>
      <ul>
        <li>
          고른 답과 방금 나온 결과: 새로고침하거나 뒤로 가도 이어서 풀 수 있게 합니다. 그 탭을 닫으면 지워집니다.
        </li>
        <li>
          보관함: 어떤 테스트에서 어떤 결과가 언제 나왔는지만 남깁니다. 고른 답은 넣지 않습니다.{" "}
          <Link href="/saved">보관함</Link>에서 지우거나 브라우저에서 이 사이트의 데이터를 지울 때까지 남습니다.
        </li>
      </ul>

      <h2>보관 기간과 삭제</h2>
      <ul>
        <li>요청 횟수 제한 기록: 해당 날짜(한국 시간)가 지난 뒤 삭제</li>
        <li>방문 통계: 개인을 알 수 없는 합계이며 서비스를 운영하는 동안 보관</li>
        <li>문의 메일: 처리한 뒤 필요 없어지면 삭제</li>
      </ul>

      <h2>광고와 쿠키</h2>
      <p>
        광고를 게재하는 경우 Google AdSense를 이용합니다. Google을 포함한 제3자 광고 사업자는 쿠키 등을 사용해
        이용자의 이전 방문 기록을 바탕으로 광고를 보여줄 수 있습니다. 맞춤 광고는{" "}
        <a href="https://adssettings.google.com">Google 광고 설정</a>에서 끌 수 있고, 자세한 내용은{" "}
        <a href="https://policies.google.com/technologies/ads">Google의 광고 정책 안내</a>를 참고하세요. 브라우저
        설정에서 쿠키를 거부할 수도 있습니다.
      </p>

      <h2>제3자 제공과 접속 기록</h2>
      <p>
        법령에 따른 요청을 제외하고 저장한 정보를 팔거나 제3자에게 제공하지 않습니다. 위의 광고는 광고 사업자가 직접
        정보를 수집합니다. 서버와 중계 장비의 운영 기록에는 접속 IP와 연 주소 등이 일시적으로 남을 수 있습니다.
      </p>

      <h2>이용자의 요청</h2>
      <p>
        열람, 정정, 삭제를 원하면 <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>로 알려 주세요.
      </p>

      <h2>변경</h2>
      <p>내용이 바뀌면 이 페이지에 알립니다. 시행일: 2026년 12월 22일</p>
    </PolicyPage>
  );
}
