import type { ExamItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";

export default defineKind<ExamItem>({
  kind: "exam",
  facts: (item) => [`${item.questions.length}문항`, "바로 채점", "3분"],
  Play,
  Result,
});
