import { caseLabel } from "../content/case-number.ts";
import type { Item, Result } from "../content/types.ts";
import type { CardSpec } from "./layout.ts";

/**
 * 결과의 한 줄 아래에 작게 놓는 단계. 전체가 몇 단계인지까지 적는다. 단계가 없는 형식은 undefined
 * 모의고사는 등급 이름이 곧 결과 이름이라 여기에 적지 않고, 맞힌 개수를 아는 화면이 따로 적는다(lib/play/exam.ts의 scoreLabel).
 */
export function stageLabel(item: Item, result: Pick<Result, "key">): string | undefined {
  const stage = stageOf(item, result);
  return stage && `${stage.of}단계 중 ${stage.at}단계`;
}

/** 단계 편에서 이 결과가 몇 번째 단계인지(1부터) */
export const stageOf = ({ kind, results }: Item, { key }: Pick<Result, "key">): { at: number; of: number } | undefined =>
  kind === "level" ? { at: results.findIndex((result) => result.key === key) + 1, of: results.length } : undefined;

/** "딱 걸림" 도장을 찍는 형식. 맞히기, 모의고사, 운세는 혐의를 가리는 결과가 아니라 뺀다. */
export const hasStamp = ({ kind }: Item): boolean => kind === "level" || kind === "type";

/** 누가 받아도 같은 그림. 내가 고른 답과 맞힌 개수, 매운맛은 그것을 아는 화면이 덧붙인다. */
export const cardSpec = (item: Item, result: Result): CardSpec => ({
  eyebrow: item.title,
  charge: item.charge,
  topic: item.topic,
  art: item.slug,
  caseNo: caseLabel(item.slug),
  label: stageLabel(item, result),
  stage: stageOf(item, result),
  stamp: hasStamp(item),
  title: result.title,
  say: result.say,
  brag: result.brag,
});
