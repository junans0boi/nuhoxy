/** 편의 주제. 홈의 색인 탭과 저장 이미지의 바탕색이 여기서 나온다. 화면에서는 색을 칠하지 않는다. 탭은 적은 순서대로 놓인다. */
export const TOPICS = {
  /** tint: 저장 이미지와 미리보기의 옅은 바탕, ink: 흰 종이와 tint 위의 글자(4.5:1 이상) */
  chat: { name: "단톡·폰", tint: "#E3ECFF", ink: "#1F55CF" },
  friend: { name: "친구랑", tint: "#FFEADD", ink: "#A84309" },
  habit: { name: "내 습관", tint: "#DFF4EA", ink: "#0A6B49" },
  meme: { name: "추억·밈", tint: "#FFF1C9", ink: "#7D5700" },
  love: { name: "연애", tint: "#FFE4ED", ink: "#B32457" },
  luck: { name: "운세", tint: "#ECE7FF", ink: "#5B3BD9" },
} as const;

export type TopicKey = keyof typeof TOPICS;
export const TOPIC_KEYS = Object.keys(TOPICS) as TopicKey[];
