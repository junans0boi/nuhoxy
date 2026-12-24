import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Charge } from "@/components/case/Charge";
import { Facts } from "@/components/case/Facts";
import { Folder } from "@/components/case/Folder";
import { MoreItems } from "@/components/MoreItems";
import { StartLink } from "@/components/play/StartLink";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN, SHEET } from "@/components/ui";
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
 * 폴더 안의 사실 칸. 모두 콘텐츠에서 센 값이다.
 * @param time 걸리는 시간. 형식의 facts가 늘 맨 끝에 적는다.
 */
function factRows(item: Item, time: string) {
  const rows =
    item.kind === "fortune"
      ? [
          { name: "넣는 것", value: "생일만" },
          { name: "총운", value: `${item.results.length}가지` },
        ]
      : [
          { name: "문항", value: `${item.questions.length}개` },
          { name: "결과", value: `${item.results.length}${STEPPED.includes(item.kind) ? "단계" : "가지"}` },
        ];
  return [...rows, { name: "걸리는 시간", value: time }];
}

/** 소개와 시작. 아래에 읽을거리 */
export default async function IntroPage({ params }: PageProps<"/t/[slug]">) {
  const item = getItem((await params).slug);
  const kind = item && kindOf(item);
  if (!kind) notFound();
  const number = caseLabel(item.slug);

  return (
    <>
      <SiteHeader />
      <main className="pb-12">
        <div className={COLUMN}>
          <Folder topic={item.topic} tab={`${number ? `사건 ${number}` : "사건"} · ${TOPICS[item.topic].name}`}>
            {/* 혐의가 크게 보이지만 이 화면의 제목은 편 이름이다. */}
            <p className="text-[0.8125rem] font-bold text-muted">혐의</p>
            <p className="font-title mt-1.5 text-[min(1.875rem,12vw)] leading-[1.28]">
              <Charge item={item} />
            </p>
            <h1 className="mt-3.5 text-xl leading-[1.35] font-extrabold tracking-[-0.03em]">{item.title}</h1>
            <p className="mt-1 mb-4 leading-[1.5] text-muted">{keepQuotes(item.tagline)}</p>
            {/* 320px 폭에서도 세 칸이 한 줄에 놓이게 칸의 최소 폭을 줄인다. */}
            <div className="[&>dl>div]:min-w-[4.25rem]">
              <Facts facts={factRows(item, kind.facts(item).at(-1) ?? "")} />
            </div>
            <div className="mt-4 pb-[3px]">
              {kind.Start ? <kind.Start item={item} /> : <StartLink slug={item.slug} counts={stepCounts(item)} />}
            </div>
          </Folder>
          <section aria-labelledby="about-title" className={`${SHEET} mt-6 px-5 py-5`}>
            <h2 id="about-title" className="font-title text-[1.1875rem]">
              사건 개요
            </h2>
            <div className="mt-3 flex flex-col gap-4 leading-[1.7]">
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
