/** 점수 계산(D7)과 콘텐츠 검사. 브라우저·서버·테스트가 함께 쓴다. */
import type { Result, Test } from "./types.ts";

export type Scorable = Pick<Test, "questions"> & { results: readonly Pick<Result, "key">[] };

/** answers[i]는 i번째 문항에서 고른 보기 번호 */
export function tally(test: Scorable, answers: readonly number[]): Map<string, number> {
  const scores = new Map(test.results.map((result) => [result.key, 0]));
  test.questions.forEach((question, i) => {
    for (const [key, weight] of Object.entries(question.choices[answers[i]]?.weights ?? {})) {
      const current = scores.get(key);
      if (current !== undefined) scores.set(key, current + weight);
    }
  });
  return scores;
}

/** 최고점 결과의 키. 동점은 결과 정의 순서 */
export function pickResult(test: Scorable, answers: readonly number[]): string {
  const scores = tally(test, answers);
  let best = test.results[0].key;
  for (const { key } of test.results) {
    if (scores.get(key)! > scores.get(best)!) best = key;
  }
  return best;
}

/**
 * 유형 일치도 1~10점 (D9). 그 결과에 줄 수 있는 최대 점수 대비 받은 점수다.
 * 다른 사람과 비교한 값이 아니다.
 */
export function matchScore(test: Scorable, answers: readonly number[], key: string): number {
  const max = test.questions.reduce(
    (sum, question) => sum + Math.max(0, ...question.choices.map((choice) => choice.weights[key] ?? 0)),
    0,
  );
  const got = tally(test, answers).get(key) ?? 0;
  return max > 0 ? Math.min(10, Math.max(1, Math.round((got / max) * 10))) : 1;
}

/**
 * 해당 결과가 나오는 답안을 찾는다. 없으면(또는 못 찾으면) null.
 * 전부 따져 보기에는 조합이 너무 많아, 여러 시작점에서 한 문항씩 바꾸며 점수 차를 키운다.
 */
export function findAnswers(test: Scorable, target: string): number[] | null {
  const targetIndex = test.results.findIndex((result) => result.key === target);
  if (targetIndex < 0) return null;

  // 앞 순서 결과와의 동점은 지는 것이므로 그만큼 불리하게 센다.
  const margin = (answers: number[]) => {
    const scores = tally(test, answers);
    const rivals = test.results
      .map((result, i) => (i === targetIndex ? -Infinity : scores.get(result.key)! + (i < targetIndex ? 1e-6 : 0)))
      .reduce((a, b) => Math.max(a, b), -Infinity);
    return scores.get(target)! - rivals;
  };

  const choiceCount = test.questions.map((question) => question.choices.length);
  const greedy = test.questions.map((question) => {
    const gain = question.choices.map((choice) => {
      const others = Object.entries(choice.weights).filter(([key]) => key !== target);
      return (choice.weights[target] ?? 0) * 10 - others.reduce((sum, [, weight]) => sum + weight, 0);
    });
    return gain.indexOf(Math.max(...gain));
  });
  const starts = [greedy, ...[0, 1, 2, 3].map((offset) => choiceCount.map((count, i) => (i + offset) % count))];

  for (const start of starts) {
    const answers = [...start];
    let best = margin(answers);
    for (let improved = true; improved; ) {
      improved = false;
      for (let i = 0; i < answers.length; i++) {
        for (let choice = 0; choice < choiceCount[i]; choice++) {
          const previous = answers[i];
          answers[i] = choice;
          const next = margin(answers);
          if (next > best) {
            best = next;
            improved = true;
          } else {
            answers[i] = previous;
          }
        }
      }
    }
    if (pickResult(test, answers) === target) return answers;
  }
  return null;
}

/** analytics의 slug 규칙과 같다. */
const SLUG = /^[a-z][a-z0-9-]{0,31}$/;
const KEY = /^[a-z0-9][a-z0-9-]{0,31}$/;
const COLOR = /^#[0-9a-f]{6}$/i;

/** 콘텐츠의 문제 목록. 비어 있으면 게시할 수 있다. */
export function validateTest(test: Test): string[] {
  const errors: string[] = [];
  const required = (value: string, name: string) => {
    if (!value.trim()) errors.push(`${name}이(가) 비었습니다`);
  };

  if (!SLUG.test(test.slug) || test.slug.startsWith("tree")) errors.push(`slug 형식 오류: "${test.slug}"`);
  required(test.title, "제목");
  required(test.category, "카테고리");
  required(test.intro, "인트로");
  required(test.shareText, "공유 문구");
  if (!COLOR.test(test.color)) errors.push(`대표색 형식 오류: "${test.color}"`);

  const keys = new Set<string>();
  for (const result of test.results) {
    if (!KEY.test(result.key)) errors.push(`결과 키 형식 오류: "${result.key}"`);
    if (keys.has(result.key)) errors.push(`결과 키 중복: ${result.key}`);
    keys.add(result.key);
    required(result.title, `${result.key} 제목`);
    required(result.description, `${result.key} 설명`);
    required(result.punchline, `${result.key} 펀치라인`);
    required(result.shareText, `${result.key} 공유 문구`);
    if (!COLOR.test(result.color)) errors.push(`${result.key} 색 형식 오류: "${result.color}"`);
  }
  if (test.results.length < 2) errors.push("결과가 2개 이상 필요합니다");
  if (test.questions.length < 1) errors.push("문항이 없습니다");

  test.questions.forEach((question, i) => {
    const name = `${i + 1}번 문항`;
    required(question.text, name);
    if (question.choices.length < 2 || question.choices.length > 4) errors.push(`${name}: 보기는 2~4개`);
    for (const choice of question.choices) {
      required(choice.text, `${name} 보기`);
      for (const [key, weight] of Object.entries(choice.weights)) {
        if (!keys.has(key)) errors.push(`${name}: 없는 결과 키 "${key}"`);
        if (!Number.isFinite(weight) || weight < 0) errors.push(`${name}: 가중치는 0 이상의 수`);
      }
    }
  });

  if (errors.length === 0) {
    for (const { key } of test.results) {
      if (!findAnswers(test, key)) errors.push(`나올 수 없는 결과: ${key}`);
    }
  }
  return errors;
}
