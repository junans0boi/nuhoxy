/** 편의 주제. 홈의 색인 탭, 폴더 색, 사건 카드의 띠가 여기서 나온다. 탭은 적은 순서대로 놓인다. */
export const TOPICS = {
  /** band: 띠와 점, tint: 폴더의 옅은 바탕, ink: 흰 종이와 tint 위의 글자(4.5:1 이상) */
  chat: { name: "단톡·폰", band: "#3D7BFF", tint: "#E3ECFF", ink: "#1F55CF" },
  friend: { name: "친구랑", band: "#FF7A2F", tint: "#FFEADD", ink: "#A84309" },
  habit: { name: "내 습관", band: "#12A672", tint: "#DFF4EA", ink: "#0A6B49" },
  meme: { name: "추억·밈", band: "#D69A00", tint: "#FFF1C9", ink: "#7D5700" },
  love: { name: "연애", band: "#EE4F87", tint: "#FFE4ED", ink: "#B32457" },
  luck: { name: "운세", band: "#7C5CFF", tint: "#ECE7FF", ink: "#5B3BD9" },
} as const;

export type TopicKey = keyof typeof TOPICS;
export const TOPIC_KEYS = Object.keys(TOPICS) as TopicKey[];
