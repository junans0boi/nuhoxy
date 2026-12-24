import Link from "next/link";
import { Suspense } from "react";
import { AdSlot } from "@/components/AdSlot";
import { MoreItems } from "@/components/MoreItems";
import { Record } from "@/components/result/Section";
import { Verdict } from "@/components/result/Verdict";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { cardSpec } from "@/lib/card/spec";
import type { PickItem } from "@/lib/content/types";
import { hitLabel } from "@/lib/pick/flow";
import { HitLine, ResultSwitch } from "./ResultSwitch";

/**
 * 맞힌 개수의 결과. ?s=가 있으면 그 채점표를, 없으면 결과 소개만 보여 준다.
 * 판정서는 맞힌 개수가 누구 것인지만 빼고 쿼리와 상관없이 같아서 미리 만들어 둔다.
 */
export function Result({ item, result }: { item: PickItem; result: PickItem["results"][number] }) {
  const { slug, shareText, color, face, version, questions } = item;
  const stages = item.results.map(({ key, min }) => ({ key, min }));
  return (
    <>
      <SiteHeader>
        <Link href={`/t/${slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        <div className={COLUMN}>
          <Verdict
            item={item}
            result={result}
            score={
              <Suspense fallback={hitLabel(result.min, null)}>
                <HitLine item={{ slug, version }} results={stages} resultKey={result.key} hits={result.min} />
              </Suspense>
            }
          />
        </div>
        <div className="min-h-[60dvh] pt-6">
          <div className={COLUMN}>
            <Suspense>
              <ResultSwitch
                item={{ slug, shareText, color, face, version, questions }}
                results={stages}
                resultKey={result.key}
                card={cardSpec(item, result)}
                ad={<AdSlot />}
              >
                <Record body={result.body} />
              </ResultSwitch>
            </Suspense>
          </div>
          <MoreItems except={slug} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
