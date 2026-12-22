import { examGrade } from "../content/score.ts";
import type { Item, Result } from "../content/types.ts";
import type { CardSpec } from "./layout.ts";

/** 저장 이미지와 미리보기에 적는 콘텐츠 제목. 모의고사는 등급까지 적는다. 정답이나 맞힌 문항은 적지 않는다. */
export const titleWithGrade = (item: Item, result: Pick<Result, "key">): string =>
  item.kind === "exam" ? `${item.title} ${examGrade(item.results, result.key)}등급` : item.title;

export const cardSpec = (item: Item, result: Result): CardSpec => ({
  eyebrow: titleWithGrade(item, result),
  title: result.title,
  say: result.say,
  color: result.color,
  face: result.face,
});
