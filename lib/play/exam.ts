/** 모의고사에서 맞힌 개수. 결과 링크(?n=13), 보관함, 저장 이미지에 남긴다. 어느 문항을 맞혔는지는 담지 않는다. */

/** 결과 하나가 나오는 맞힌 개수의 범위 */
export interface ScoreRange {
  /** 문항 수 */
  total: number;
  from: number;
  to: number;
}

/** results는 낮은 점수부터 놓여 있고 min은 그 등급이 시작하는 개수다. */
export function scoreRange(
  { questions, results }: { questions: readonly unknown[]; results: readonly { key: string; min: number }[] },
  key: string,
): ScoreRange {
  const at = results.findIndex((result) => result.key === key);
  return { total: questions.length, from: results[at].min, to: (results[at + 1]?.min ?? questions.length + 1) - 1 };
}

/** 등급과 맞는 개수만 믿는다. 링크를 고쳐 쓴 값이나 문항이 바뀌기 전의 값은 undefined */
export const fitScore = (score: number | undefined, { from, to }: ScoreRange): number | undefined =>
  score !== undefined && score >= from && score <= to ? score : undefined;

/** 링크의 n 값 */
export const parseScore = (raw: string | null, range: ScoreRange): number | undefined =>
  raw !== null && /^\d{1,2}$/.test(raw) ? fitScore(Number(raw), range) : undefined;

export const scoreLabel = (total: number, score: number): string => `${total}문항 중 ${score}개 맞힘`;
