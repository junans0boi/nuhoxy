import type { Item, Result } from "../content/types.ts";
import type { CardSpec } from "./layout.ts";

/**
 * 결과의 한 줄 아래에 작게 놓는 단계. 전체가 몇 단계인지까지 적는다. 단계가 없는 형식은 undefined
 * 모의고사는 등급 이름이 곧 결과 이름이라 여기에 적지 않고, 맞힌 개수를 아는 화면이 따로 적는다(lib/play/exam.ts의 scoreLabel).
 */
export function stageLabel(item: Item, { key }: Pick<Result, "key">): string | undefined {
  const { kind, results } = item;
  if (kind === "level") return `${results.length}단계 중 ${results.findIndex((result) => result.key === key) + 1}단계`;
}

/** 누가 받아도 같은 그림. 내가 고른 답과 맞힌 개수는 그것을 아는 화면이 덧붙인다. */
export const cardSpec = (item: Item, result: Result): CardSpec => ({
  eyebrow: item.title,
  label: stageLabel(item, result),
  title: result.title,
  say: result.say,
  brag: result.brag,
  color: result.color,
  face: result.face,
});
