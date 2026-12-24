import Link from "next/link";
import { Suspense } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Face } from "@/components/Face";
import { MoreItems } from "@/components/MoreItems";
import { ResultNote } from "@/components/result/ResultNote";
import { RESULT_FACE, SCORE_LINE } from "@/components/result/ResultScreen";
import { SourceMark } from "@/components/result/SourceMark";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { cardSpec } from "@/lib/card/spec";
import { COLORS, type PickItem } from "@/lib/content/types";
import { hitLabel } from "@/lib/pick/flow";
import { HitLine, ResultSwitch } from "./ResultSwitch";

/**
 * 맞힌 개수의 결과. ?s=가 있으면 그 채점표를, 없으면 결과 소개만 보여 준다.
 * 색, 얼굴, 이름은 쿼리와 상관없이 같아서 미리 만들어 둔다.
 */
export function Result({ item, result }: { item: PickItem; result: PickItem["results"][number] }) {
  const { slug, shareText, color, face, version, questions } = item;
  const stages = item.results.map(({ key, min }) => ({ key, min }));
  return (
    <div style={{ backgroundColor: COLORS[result.color] }}>
      <SiteHeader>
        <Link href={`/t/${slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        <div className={`${COLUMN} pb-7 text-center`}>
          <Face face={result.face} className={`mx-auto ${RESULT_FACE} animate-pop`} />
          <h1 className="font-title mt-1 text-[2.25rem]">{result.title}</h1>
          <p className="mt-1.5 text-lg leading-[1.4] font-bold text-balance">{result.say}</p>
          <p className={SCORE_LINE}>
            <Suspense fallback={hitLabel(result.min, null)}>
              <HitLine item={{ slug, version }} results={stages} resultKey={result.key} hits={result.min} />
            </Suspense>
          </p>
          <ResultNote brag={result.brag} />
          <SourceMark />
        </div>
        <div className="min-h-[60dvh] rounded-t-[26px] bg-paper pt-6 pb-12">
          <div className={COLUMN}>
            <Suspense>
              <ResultSwitch
                item={{ slug, shareText, color, face, version, questions }}
                results={stages}
                resultKey={result.key}
                card={cardSpec(item, result)}
                ad={<AdSlot />}
              >
                <div className="mt-8 flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
                  {result.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </ResultSwitch>
            </Suspense>
          </div>
          <MoreItems except={slug} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
