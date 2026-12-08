/** 소수파 지수 계산(A6). 서버가 계산해 보내고 브라우저는 그대로 보여 준다. */
import { MINORITY_QUESTIONS } from "../../content/minority.ts";

/** 이 표 수가 모이기 전에는 비율을 알려 주지 않고 지수에서도 뺀다(D23). */
export const MIN_VOTES = 30;

/** 문항 id → 고른 보기(0 또는 1) */
export type Choices = Record<string, 0 | 1>;
/** 문항 id → 보기별 표 수 */
export type Counts = ReadonlyMap<string, readonly [number, number]>;

export interface QuestionReport {
  id: string;
  /** 보기별 비율(%). null이면 집계 중 */
  percent: [number, number] | null;
  /** 내 선택이 더 적은 쪽인지. null이면 집계 중. 반반은 소수파가 아니다. */
  minority: boolean | null;
}

export interface Report {
  /** 비율이 공개된 문항 수 */
  eligible: number;
  /** 그중 내가 소수파인 문항 수 */
  minority: number;
  /** 소수파 지수(%) = minority / eligible. 공개된 문항이 없으면 null */
  index: number | null;
  questions: QuestionReport[];
}

export function buildReport(choices: Choices, counts: Counts): Report {
  const questions = MINORITY_QUESTIONS.map(({ id }): QuestionReport => {
    const [a, b] = counts.get(id) ?? [0, 0];
    const total = a + b;
    if (total < MIN_VOTES) return { id, percent: null, minority: null };
    // 적은 쪽을 내림해서, 소수파인데 50%로 보이는 일이 없게 한다.
    const smaller = Math.floor((Math.min(a, b) * 100) / total);
    const percent: [number, number] = a <= b ? [smaller, 100 - smaller] : [100 - smaller, smaller];
    return { id, percent, minority: [a, b][choices[id]] * 2 < total };
  });
  const eligible = questions.filter((question) => question.minority !== null).length;
  const minority = questions.filter((question) => question.minority).length;
  return { eligible, minority, index: eligible ? Math.round((minority / eligible) * 100) : null, questions };
}
