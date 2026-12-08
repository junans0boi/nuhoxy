/** 사이트 공통 상수. 서버와 브라우저 모두에서 쓴다. */
export const SITE_NAME = "너혹시";

export const SITE_DESCRIPTION = "너 혹시 ○○ 아니야? 재미로 해 보는 테스트와 시즌 콘텐츠";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nuhoxy.com").replace(/\/+$/, "");

/** 화면·카드에 적는 짧은 주소 */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

/** 운영 브랜드는 등록된 법인이 아니다. 법인처럼 표기하지 않는다. */
export const OPERATOR = {
  name: "이준환",
  brand: "STEADY TO VIVID STUDIO",
  homepage: "steady2vivid.kro.kr",
  email: "steady2vivid@gmail.com",
} as const;
