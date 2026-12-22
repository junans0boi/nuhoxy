import { ResultScreen } from "@/components/result/ResultScreen";
import type { LevelItem } from "@/lib/content/types";

export function Result({ item, result }: { item: LevelItem; result: LevelItem["results"][number] }) {
  const stage = item.results.indexOf(result) + 1;
  return <ResultScreen item={item} result={result} label={`${item.results.length}단계 중 ${stage}단계`} />;
}
