/** 콘텐츠 파일을 짧게 쓰기 위한 도우미 */
import type { Choice, Question } from "./types.ts";

/** 보기 하나. main에 2점, sub가 있으면 1점 */
export const c = (text: string, main: string, sub?: string): Choice => ({
  text,
  weights: sub ? { [main]: 2, [sub]: 1 } : { [main]: 2 },
});

export const q = (text: string, ...choices: Choice[]): Question => ({ text, choices });
