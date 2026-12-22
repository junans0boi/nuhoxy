import type { ExamItem } from "@/lib/content/types";

/** 브라우저로 보내는 문항. 출처 주소는 뺀다. */
export type ExamQuestion = Omit<ExamItem["questions"][number], "source">;

export const examQuestions = (item: ExamItem): ExamQuestion[] =>
  item.questions.map(({ text, choices, answer, note }) => ({ text, choices, answer, note }));
