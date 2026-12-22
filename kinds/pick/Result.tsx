import Link from "next/link";
import { Suspense } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Face } from "@/components/Face";
import { MoreItems } from "@/components/ItemBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { cardSpec } from "@/lib/card/spec";
import { COLORS, type PickItem } from "@/lib/content/types";
import { HitLine, ResultSwitch } from "./ResultSwitch";

/**
 * 맞힌 개수의 결과. ?s=가 있으면 그 채점표를, 없으면 결과 소개만 보여 준다.
 * 색, 얼굴, 이름은 쿼리와 상관없이 같아서 미리 만들어 둔다.
 */
export function Result({ item, result }: { item: PickItem; result: PickItem["results"][number] }) {
  const { slug, shareText, color, face, version, questions } = item;
  const stages = item.results.map(({ key, min }) => ({ key, min }));
  const hits = `${questions.length}개 중 ${result.min}개 정답`;
  return (
    <div style={{ backgroundColor: COLORS[result.color] }}>
      <SiteHeader>
        <Link href={`/t/${slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        <div className={`${COLUMN} pb-9 text-center`}>
          <Face face={result.face} className="mx-auto w-[min(200px,52vw)] animate-pop" />
          <p className="mt-2 font-extrabold">
            <Suspense fallback={hits}>
              <HitLine item={{ slug, version }} results={stages} resultKey={result.key} text={hits} />
            </Suspense>
          </p>
          <h1 className="font-title mt-1 text-[2.5rem]">{result.title}</h1>
          <p className="mt-2 text-lg leading-[1.45] font-bold text-balance">{result.say}</p>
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
                <p className="mt-8 rounded-[18px] px-[18px] py-4 leading-[1.5] font-bold" style={{ backgroundColor: COLORS[result.color] }}>
                  <span className="block text-sm font-extrabold">자랑할 점</span>
                  {result.brag}
                </p>
                <div className="mt-6 flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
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
