import { ResultScreen } from "@/components/result/ResultScreen";
import type { FortuneItem } from "@/lib/content/types";
import { formProps } from "./formProps";
import { FortuneLines } from "./FortuneLines";

export function Result({ item, result }: { item: FortuneItem; result: FortuneItem["results"][number] }) {
  const { money, work, love } = item;
  return (
    <ResultScreen item={item} result={result} label={`${item.year}년 총운`}>
      <FortuneLines key={result.key} resultKey={result.key} money={money} work={work} love={love} form={formProps(item)} />
    </ResultScreen>
  );
}
