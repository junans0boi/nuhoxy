/**
 * 소수파 지수 구간별 한마디(A6). 결과 화면과 홈 상세 패널이 함께 쓴다.
 * 구간은 위에서부터 고른다: 지수가 max 이하인 첫 구간.
 */
export const MINORITY_TIERS = [
  { max: 0, range: "0%", text: "다수결이 사람이라면 바로 너" },
  { max: 30, range: "30% 이하", text: "대체로 무난, 가끔 고집" },
  { max: 60, range: "60% 이하", text: "다수와 소수를 넘나드는 경계인" },
  { max: 100, range: "그 이상", text: "대세는 남 얘기, 취향 확고한 마이웨이" },
] as const;

export type MinorityTier = (typeof MINORITY_TIERS)[number];

/** index는 0~100(%). */
export const minorityTier = (index: number): MinorityTier =>
  MINORITY_TIERS.find((tier) => index <= tier.max) ?? MINORITY_TIERS[MINORITY_TIERS.length - 1];
