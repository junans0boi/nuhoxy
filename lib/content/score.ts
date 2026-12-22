/**
 * 점수 계산. 브라우저, 콘텐츠 검사, 테스트가 함께 쓴다. 같은 답이면 늘 같은 결과다.
 * answers[i]는 i번째 문항에서 고른 보기 번호(0부터)다.
 */
import type { LevelItem, TypeItem } from "./types.ts";

type Answers = readonly number[];
/** 브라우저에는 결과 글을 뺀 나머지만 보내므로 필요한 칸만 받는다. */
export type LevelScoring = Pick<LevelItem, "questions"> & { results: readonly { key: string; min: number }[] };
export interface ExamScoring {
  questions: readonly { answer: number }[];
  results: readonly { key: string; min: number }[];
}
export type TypeScoring = Pick<TypeItem, "questions"> & { results: readonly { key: string }[] };

/** 결과를 가른 답 하나. 결과 화면의 "이 답 때문에" 한 줄에 쓴다. */
export interface Reason {
  question: string;
  choice: string;
}

/** 점수가 속한 단계. results는 min이 작은 것부터 놓여 있고 첫 min은 0이다. (level, exam, pick) */
export function stageFor<R extends { min: number }>(results: readonly R[], score: number): R {
  let stage = results[0];
  for (const result of results) if (score >= result.min) stage = result;
  return stage;
}

export const levelPoints = ({ questions }: Pick<LevelItem, "questions">, answers: Answers): number =>
  questions.reduce((sum, { choices }, i) => sum + (choices[answers[i]]?.points ?? 0), 0);

export const levelResult = (item: LevelScoring, answers: Answers): string =>
  stageFor(item.results, levelPoints(item, answers)).key;

/**
 * 결과를 가장 잘 보여 주는 답. 위쪽 단계면 보기들의 평균보다 점수를 가장 많이 올린 답, 아래쪽이면 가장 많이 내린 답이다.
 * 가운데 단계는 어느 쪽으로도 치우치지 않은 결과라, 내 평균 점수에 가장 가까운 답을 고른다.
 */
export function levelReason(item: LevelScoring, answers: Answers): Reason {
  const total = levelPoints(item, answers);
  const side = Math.sign(item.results.indexOf(stageFor(item.results, total)) - (item.results.length - 1) / 2);
  const mine = total / item.questions.length;
  const pulls = item.questions.map(({ choices }, i) => {
    const average = choices.reduce((sum, choice) => sum + choice.points, 0) / choices.length;
    const points = choices[answers[i]]?.points ?? average;
    return side === 0 ? -Math.abs(points - mine) : (points - average) * side;
  });
  return reasonAt(item.questions, answers, pulls.indexOf(Math.max(...pulls)));
}

/** 가중치 합이 가장 큰 결과. 같으면 results에서 앞에 있는 것 */
export function typeResult(item: TypeScoring, answers: Answers): string {
  const scores = item.results.map(({ key }) =>
    item.questions.reduce((sum, { choices }, i) => sum + (choices[answers[i]]?.weights[key] ?? 0), 0),
  );
  return item.results[scores.indexOf(Math.max(...scores))].key;
}

/** 나온 결과에 가장 큰 가중치를 준 답 */
export function typeReason(item: TypeScoring, answers: Answers): Reason {
  const key = typeResult(item, answers);
  const pulls = item.questions.map(({ choices }, i) => choices[answers[i]]?.weights[key] ?? 0);
  return reasonAt(item.questions, answers, pulls.indexOf(Math.max(...pulls)));
}

/** 맞힌 개수 */
export const examScore = ({ questions }: Pick<ExamScoring, "questions">, answers: Answers): number =>
  questions.filter((question, i) => question.answer === answers[i]).length;

/** 맞힌 개수가 속한 등급 */
export const examResult = (item: ExamScoring, answers: Answers): string => stageFor(item.results, examScore(item, answers)).key;

/** 등급 숫자. results는 낮은 점수부터 놓여 있고, 시험 등급은 1이 가장 높다. */
export const examGrade = (results: readonly { key: string }[], key: string): number =>
  results.length - results.findIndex((result) => result.key === key);

function reasonAt(
  questions: readonly { text: string; choices: readonly { text: string }[] }[],
  answers: Answers,
  index: number,
): Reason {
  const { text, choices } = questions[index];
  return { question: text, choice: choices[answers[index]]?.text ?? "" };
}
