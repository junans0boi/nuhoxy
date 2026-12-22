import type { LevelItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";

export default defineKind<LevelItem>({
  kind: "level",
  facts: (item) => [`${item.questions.length}문항`, "1분"],
  Play,
  Result,
});
