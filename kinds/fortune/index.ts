import type { FortuneItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";
import { Start } from "./Start";

export default defineKind<FortuneItem>({
  kind: "fortune",
  facts: () => ["총운과 돈, 일, 연애", "10초"],
  Start,
  Play,
  Result,
});
