import { CaseCard } from "@/components/case/CaseCard";
import { CaseTabs } from "@/components/CaseTabs";
import { TOPIC_KEYS, TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { homeOrder } from "@/lib/home/board";

/**
 * 홈의 사건 파일함. 카드는 모두 서버에서 그려 두고, 색인 탭(CaseTabs)은 감추고 보이는 일만 한다.
 * 그래서 스크립트가 없어도 모든 편의 링크가 있다. 순서는 homeOrder, 탭은 열린 편이 있는 주제만.
 */
export function ItemBoard({ items }: { items: readonly Item[] }) {
  const tabs = TOPIC_KEYS.map((key) => ({
    key,
    name: TOPICS[key].name,
    band: TOPICS[key].band,
    count: items.filter((item) => item.topic === key).length,
  })).filter(({ count }) => count > 0);
  return (
    <section aria-labelledby="cases-title" className="pt-7 lg:pt-8">
      <h2 id="cases-title" className="font-title px-5 pb-3 text-[1.375rem] lg:px-1">
        사건 파일함
      </h2>
      <CaseTabs
        tabs={tabs}
        cards={homeOrder(items).map((item) => ({ slug: item.slug, topic: item.topic, card: <CaseCard item={item} /> }))}
      />
    </section>
  );
}
