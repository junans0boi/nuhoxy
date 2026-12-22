import { ResultScreen } from "@/components/result/ResultScreen";
import type { LevelItem } from "@/lib/content/types";

export function Result({ item, result }: { item: LevelItem; result: LevelItem["results"][number] }) {
  return <ResultScreen item={item} result={result} />;
}
