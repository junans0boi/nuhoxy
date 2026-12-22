/** 사이트 공통 상수. 서버와 브라우저 모두에서 쓴다. NEXT_PUBLIC_ 값은 빌드할 때 고정된다. */
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "너혹시";

export const SITE_DESCRIPTION = "로그인 없이 1분이면 끝나는 가벼운 테스트 모음";

/** 기본값은 지금 운영하는 주소다. 아직 사지 않은 도메인을 쓰지 않는다. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nuhoxy.kro.kr").replace(/\/+$/, "");

/** 화면과 저장 이미지에 적는 짧은 주소 */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

/** 운영 브랜드는 등록된 법인이 아니다. 법인처럼 표기하지 않는다. */
export const OPERATOR = {
  name: "이준환",
  brand: "STEADY TO VIVID STUDIO",
  homepage: "steady2vivid.kro.kr",
  email: "steady2vivid@gmail.com",
} as const;
