import { ResultScreen } from "@/components/result/ResultScreen";
import type { FortuneItem } from "@/lib/content/types";
import { formProps } from "./formProps";
import { FortuneLines, NextBirth } from "./FortuneLines";

export function Result({ item, result }: { item: FortuneItem; result: FortuneItem["results"][number] }) {
  const { slug, money, work, love } = item;
  const form = formProps(item);
  return (
    <ResultScreen
      item={item}
      result={result}
      label={`${item.year}년 총운`}
      highlights={<FortuneLines key={result.key} slug={slug} resultKey={result.key} counts={form.lines} money={money} work={work} love={love} />}
    >
      <NextBirth key={result.key} resultKey={result.key} form={form} />
    </ResultScreen>
  );
}
