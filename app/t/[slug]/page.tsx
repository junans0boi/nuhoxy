import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Charge } from "@/components/case/Charge";
import { Evidence } from "@/components/case/Evidence";
import { MoreItems } from "@/components/MoreItems";
import { StartLink } from "@/components/play/StartLink";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { kindOf } from "@/kinds/registry";
import { caseLabel } from "@/lib/content/case-number";
import { getItem, getItems } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { keepQuotes } from "@/lib/design/text";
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

/** 결과가 단계로 나뉘는 형식은 "5단계", 갈래로 나뉘는 형식은 "10가지" */
const STEPPED: readonly Item["kind"][] = ["level", "exam", "pick"];

/**
 * "10문항 · 결과 5단계 · 1분". 모두 콘텐츠에서 센 값이다.
 * @param time 걸리는 시간. 형식의 facts가 늘 맨 끝에 적는다.
 */
const factLine = (item: Item, time: string): string =>
  [
    item.kind === "fortune" ? "생일만 넣어요" : `${item.questions.length}문항`,
    `결과 ${item.results.length}${STEPPED.includes(item.kind) ? "단계" : "가지"}`,
    time,
  ].join(" · ");

/** 소개와 시작. 아래에 읽을거리 */
export default async function IntroPage({ params }: PageProps<"/t/[slug]">) {
  const item = getItem((await params).slug);
  const kind = item && kindOf(item);
  if (!kind) notFound();

  return (
    <>
      <SiteHeader />
      <main className="pb-12">
        <div className={COLUMN}>
          {/* 혐의가 크게 보이지만 이 화면의 제목은 편 이름이다. */}
          <div className="rounded-[26px] p-6 lg:mt-4" style={{ backgroundColor: TOPICS[item.topic].fill }}>
            <p className="text-sm font-bold text-ink/75 tabular-nums">사건 {caseLabel(item.slug)}</p>
            <p className="font-title mt-1.5 text-[min(2rem,11vw)] leading-[1.26]">
              <Charge item={item} />
            </p>
            <Evidence of={item.slug} className="mx-auto mt-5 w-[min(100%,14rem)]" />
          </div>
          <h1 className="mt-5 text-lg leading-[1.4] font-bold tracking-[-0.02em]">{item.title}</h1>
          <p className="mt-0.5 leading-[1.55] text-muted">{keepQuotes(item.tagline)}</p>
          <p className="mt-0.5 leading-[1.55] text-muted">{factLine(item, kind.facts(item).at(-1) ?? "")}</p>
          <div className="mt-6">{kind.Start ? <kind.Start item={item} /> : <StartLink slug={item.slug} counts={stepCounts(item)} />}</div>
          <section aria-labelledby="about-title" className="mt-11">
            <h2 id="about-title" className="font-title text-[1.25rem]">
              사건 개요
            </h2>
            <div className="mt-3 flex flex-col gap-4 leading-[1.75]">
              {item.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
          <AdSlot />
        </div>
        <MoreItems except={item.slug} />
      </main>
      <SiteFooter />
    </>
  );
}
