/** 편의 주제. 홈의 색인 탭과 저장 이미지의 바탕색이 여기서 나온다. 화면은 편마다 이 색 하나만 쓴다. 탭은 적은 순서대로 놓인다. */
export const TOPICS = {
  /** fill: 카드와 소개, 판정서 머리의 색 면(글자는 ink), tint: 문항 화면과 저장 이미지와 미리보기의 옅은 바탕, ink: 흰 종이와 tint 위의 글자(4.5:1 이상) */
  chat: { name: "단톡·폰", fill: "#BFD4FF", tint: "#E3ECFF", ink: "#1F55CF" },
  friend: { name: "친구랑", fill: "#FFCBA8", tint: "#FFEADD", ink: "#A84309" },
  habit: { name: "내 습관", fill: "#AEE6CC", tint: "#DFF4EA", ink: "#0A6B49" },
  meme: { name: "추억·밈", fill: "#FFD071", tint: "#FFF1C9", ink: "#7D5700" },
  love: { name: "연애", fill: "#FFBFD2", tint: "#FFE4ED", ink: "#B32457" },
  luck: { name: "운세", fill: "#D3C7FF", tint: "#ECE7FF", ink: "#5B3BD9" },
} as const;

export type TopicKey = keyof typeof TOPICS;
export const TOPIC_KEYS = Object.keys(TOPICS) as TopicKey[];
