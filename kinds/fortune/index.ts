import type { FortuneItem } from "@/lib/content/types";
import { defineKind } from "../contract";
import { Play } from "./Play";
import { Result } from "./Result";
import { Start } from "./Start";

export default defineKind<FortuneItem>({
  kind: "fortune",
  facts: () => ["총운부터 연애까지", "10초"],
  Start,
  Play,
  Result,
});
