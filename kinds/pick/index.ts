import type { PickItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";

export default defineKind<PickItem>({
  kind: "pick",
  facts: (item) => [`${item.questions.length}문항`, "30초"],
  Play,
  Result,
});
