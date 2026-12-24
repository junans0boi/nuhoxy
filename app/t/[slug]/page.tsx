import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Face } from "@/components/Face";
import { MoreItems } from "@/components/MoreItems";
import { StartLink } from "@/components/play/StartLink";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { kindOf } from "@/kinds/registry";
import { getItem, getItems } from "@/lib/content/registry";
import { COLORS, type Item } from "@/lib/content/types";
import { itemImage, pageMetadata } from "@/lib/share/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const item = getItem((await params).slug);
  if (!item) return {};
  return pageMetadata({ title: item.title, description: item.shareText, path: `/t/${item.slug}`, image: itemImage(item) });
}

/** 풀다 나간 자리를 아는 형식의, 문항마다의 보기 수 */
const stepCounts = (item: Item): number[] =>
  item.kind === "pick" || item.kind === "fortune" ? [] : item.questions.map(({ choices }) => choices.length);

/** 소개와 시작. 아래에 읽을거리 */
export default async function IntroPage({ params }: PageProps<"/t/[slug]">) {
  const item = getItem((await params).slug);
  const kind = item && kindOf(item);
  if (!kind) notFound();

  return (
    <div style={{ backgroundColor: COLORS[item.color] }}>
      <SiteHeader />
      <main>
        <div className={`${COLUMN} pb-9 text-center`}>
          <Face face={item.face} className="sticker mx-auto w-[min(226px,58vw)] rotate-[4deg]" />
          <h1 className="font-title mt-3 text-[2.5rem]">{item.title}</h1>
          <p className="mt-2 text-lg leading-[1.45] font-bold text-balance">{item.tagline}</p>
          <ul className="mt-3 mb-5 flex justify-center gap-4 font-bold">
            {kind.facts(item).map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          {kind.Start ? (
            <kind.Start item={item} />
          ) : (
            <StartLink slug={item.slug} counts={stepCounts(item)} />
          )}
        </div>
        <div className="rounded-t-[26px] bg-paper pt-8 pb-12">
          <div className={COLUMN}>
            <div className="flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
              {item.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <AdSlot />
          </div>
          <MoreItems except={item.slug} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
