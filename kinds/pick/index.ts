import type { PickItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";
import { Start } from "./Start";

export default defineKind<PickItem>({
  kind: "pick",
  facts: (item) => [`${item.questions.length}문항`, "30초"],
  Start,
  Play,
  Result,
});
