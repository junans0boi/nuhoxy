import type { TypeItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";

export default defineKind<TypeItem>({
  kind: "type",
  facts: (item) => [`${item.questions.length}문항`, `결과 ${item.results.length}가지`, "2분"],
  Play,
  Result,
});
