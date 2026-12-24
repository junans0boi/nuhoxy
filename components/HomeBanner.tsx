import { BannerCarousel, type CarouselSlide } from "@/components/BannerCarousel";
import { Charge } from "@/components/case/Charge";
import { Facts } from "@/components/case/Facts";
import { Redacted } from "@/components/case/Redacted";
import { Stamp } from "@/components/case/Stamp";
import { kindOf } from "@/kinds/registry";
import { caseLabel } from "@/lib/content/case-number";
import { getItems, getSlides } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";
import { BANNER_LIMIT, NEW_CASE_ID, type Slide } from "@/lib/home/banners";
import { newestCase } from "@/lib/home/board";
import { caseFacts } from "@/lib/home/facts";
import { whenParts } from "@/lib/home/next";

/** 혐의 한 줄처럼 긴 제목 */
const TITLE = "font-title text-[1.6875rem] lg:text-[2.125rem]";
/** content/banners.ts에 적은 짧은 두 줄. 사실 칸이 없는 자리를 크게 채운다. */
const SHORT_TITLE = "font-title text-[2.125rem] leading-[1.18] whitespace-pre-line lg:text-[2.5rem]";
const SUB = "mt-2 text-[0.9375rem] leading-[1.45] font-semibold text-balance whitespace-pre-line text-muted";

/** 맨 앞 폴더: 가장 최근에 열린 편. 공개 순서(content/schedule.ts)에서 저절로 나온다. */
function newCaseSlide(): CarouselSlide | undefined {
  const newest = newestCase(getItems());
  if (!newest) return undefined;
  const { item, time, fresh } = newest;
  const { month, day } = whenParts(time);
  return {
    id: NEW_CASE_ID,
    href: `/t/${item.slug}`,
    topic: item.topic,
    // 쉬는 주가 이어져 연 지 오래됐으면 "이번 주"라고 하지 않는다.
    tab: fresh ? "이번 주 새 사건" : "가장 최근 사건",
    cta: "테스트 시작",
    label: `테스트 시작: ${item.title}`,
    main: (
      <>
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <p className="flex flex-1 basis-[8.5rem] flex-wrap gap-x-2.5 text-[0.8125rem] font-bold text-muted tabular-nums">
            <span>{caseLabel(item.slug)}</span>
            <span>{TOPICS[item.topic].name}</span>
            <span>
              {month}월 {day}일 공개
            </span>
          </p>
          {fresh && <Stamp>신규</Stamp>}
        </div>
        <p className={TITLE}>
          <Charge item={item} />
        </p>
        <p className={SUB}>{item.title}</p>
      </>
    ),
    facts: <Facts facts={caseFacts(item, kindOf(item)?.facts(item) ?? [])} />,
  };
}

const bannerSlide = ({ id, href, topic, tag, title, mark, sub, cta, sealed }: Slide): CarouselSlide => ({
  id,
  href,
  topic,
  tab: tag,
  cta,
  label: `${cta}: ${sealed ? sub.replace("\n", " ") : title.replace("\n", " ")}`,
  main: (
    <div className="flex h-full flex-col justify-center">
      <p className={title.split("\n").every((line) => line.length <= BANNER_LIMIT.titleLine) ? SHORT_TITLE : TITLE}>
        {sealed ? <Redacted item={{ charge: title, chargeMark: mark }} /> : <Charge item={{ charge: title, chargeMark: mark }} />}
      </p>
      <p className={SUB}>{sub}</p>
    </div>
  ),
});

/**
 * 홈 맨 위 알림판. 보일 폴더는 빌드 때 서버가 고른다(새 사건, 그 뒤로 content/banners.ts. 홈은 매일 18:05에 다시 만든다).
 * 폴더 속 글은 서버에서 그려 넘기고, 브라우저에는 넘기기와 멈춤만 내려간다. 보일 것이 없으면 그리지 않는다.
 */
export function HomeBanner() {
  const newCase = newCaseSlide();
  const slides = [...(newCase ? [newCase] : []), ...getSlides().map(bannerSlide)];
  return slides.length > 0 && <BannerCarousel slides={slides} />;
}
