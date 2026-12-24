/** 검사를 통과하는 콘텐츠. 테스트마다 한 군데씩 망가뜨려 쓴다. */
import type { ColorKey, ExamItem, FaceShape, FortuneItem, LevelItem, PickItem, Result, TypeItem } from "../lib/content/types.ts";

const SHAPES: FaceShape[] = ["egg", "bread", "blob", "drop", "cloud", "block", "ghost", "star"];
const COLORS: ColorKey[] = ["red", "blue", "yellow", "green", "pink", "purple", "orange", "sky"];

const reading = (name: string) => [`${name} 이야기. ${"버스를 놓치고 다음 버스를 기다리며 떡볶이를 먹었다. ".repeat(8)}`];

const result = (i: number): Result => ({
  key: `r${i}`,
  title: `결과 ${i}`,
  say: `${i}번이 나왔다`,
  brag: `${i}번이라 좋다`,
  body: reading(`결과 ${i}`),
  color: COLORS[i % 8],
  face: { shape: SHAPES[i % 8], color: "white", eyes: "dot", mouth: i < 8 ? "smile" : "flat" },
});

const base = {
  slug: "sample",
  title: "견본 테스트",
  charge: "너 혹시 견본만 보고 넘어갔지?",
  chargeMark: "견본만",
  topic: "habit",
  tagline: "견본이에요",
  about: reading("견본"),
  shareText: "너도 해 봐",
  color: "red",
  face: { shape: "egg", color: "yellow", eyes: "dot", mouth: "smile" },
  review: "2026-12-22",
} as const;

const range = (length: number) => Array.from({ length }, (_, i) => i);
const common = () => structuredClone({ ...base, about: [...base.about] });

export const levelItem = (): LevelItem => ({
  ...common(),
  kind: "level",
  questions: range(10).map((i) => ({
    text: `${i + 1}번째 장면`,
    choices: range(4).map((points) => ({ text: `보기 ${points}`, points })),
  })),
  results: [0, 10, 14, 17, 21].map((min, i) => ({ ...result(i), min })),
});

/** 문항마다 보기 4개가 결과 8개에 고르게 돌아간다. */
export const typeItem = (): TypeItem => ({
  ...common(),
  kind: "type",
  questions: range(8).map((q) => ({
    text: `${q + 1}번째 장면`,
    choices: range(4).map((c) => ({ text: `보기 ${c}`, weights: { [`r${(q + c * 2) % 8}`]: 2, [`r${(q * 3 + c + 1) % 8}`]: 1 } })),
  })),
  results: range(8).map(result),
});

export const examItem = (): ExamItem => ({
  ...common(),
  kind: "exam",
  questions: range(12).map((i) => ({
    text: `${i + 1}번 문제`,
    choices: ["가", "나", "다", "라"],
    answer: i % 4,
    note: "해설",
    source: "https://example.com/a",
  })),
  results: [0, 3, 6, 9, 12].map((min, i) => ({ ...result(i), min })),
});

export const pickItem = (): PickItem => ({
  ...common(),
  kind: "pick",
  version: 1,
  questions: range(5).map((i) => ({ text: `${i + 1}번째 고르기`, a: "이쪽", b: "저쪽" })),
  results: range(6).map((min) => ({ ...result(min), min })),
});

export const fortuneItem = (): FortuneItem => ({
  ...common(),
  kind: "fortune",
  year: 2027,
  results: range(12).map(result),
  money: ["돈 하나", "돈 둘"],
  work: ["일 하나"],
  love: ["연애 하나"],
});
