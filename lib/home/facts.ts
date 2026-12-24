import type { Item } from "../content/types.ts";

/**
 * 새 사건에 칸으로 나눠 적는 사실: 문항 수, 결과 가짓수, 걸리는 시간. 모두 콘텐츠와 형식에서 나온 실제 값이다.
 * @param summary 형식이 적어 준 사실(kinds/<kind>의 facts). 걸리는 시간은 여기서 읽고, 없으면 그 칸을 뺀다.
 */
export function caseFacts(item: Item, summary: readonly string[]): { name: string; value: string }[] {
  const time = summary.map((text) => /\d+(?:초|분)$/.exec(text)?.[0]).find(Boolean);
  return [
    { name: "문항", value: "questions" in item ? `${item.questions.length}개` : "생일만" },
    { name: "결과", value: `${item.results.length}가지` },
    ...(time ? [{ name: "걸리는 시간", value: time }] : []),
  ];
}
