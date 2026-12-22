import { examGrade } from "../content/score.ts";
import type { Item, Result } from "../content/types.ts";
import type { CardSpec } from "./layout.ts";

/** 결과 이름 위의 짧은 글. 전체가 몇 단계인지까지 적어 9등급제로 읽히지 않게 한다. 단계가 없는 형식은 undefined */
export function stageLabel(item: Item, { key }: Pick<Result, "key">): string | undefined {
  const { kind, results } = item;
  if (kind === "level") return `${results.length}단계 중 ${results.findIndex((result) => result.key === key) + 1}단계`;
  if (kind === "exam") return `${results.length}등급 중 ${examGrade(results, key)}등급`;
}

export const cardSpec = (item: Item, result: Result): CardSpec => ({
  eyebrow: item.title,
  label: stageLabel(item, result),
  title: result.title,
  say: result.say,
  color: result.color,
  face: result.face,
});
