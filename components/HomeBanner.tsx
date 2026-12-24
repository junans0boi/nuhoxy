import { BannerCarousel, type CarouselSlide } from "@/components/BannerCarousel";
import { Charge } from "@/components/case/Charge";
import { Redacted } from "@/components/case/Redacted";
import { kindOf } from "@/kinds/registry";
import { getItems, getSlides } from "@/lib/content/registry";
import { BANNER_LIMIT, NEW_CASE_ID, type Slide } from "@/lib/home/banners";
import { newestCase } from "@/lib/home/board";

/** 혐의 한 줄처럼 긴 제목 */
const TITLE = "font-title text-[2rem] leading-[1.26] lg:text-[2.75rem]";
/** content/banners.ts에 적은 짧은 두 줄. 줄바꿈을 그대로 살린다. */
const SHORT_TITLE = "font-title text-[2.125rem] leading-[1.22] whitespace-pre-line lg:text-[2.75rem]";
const SUB = "mt-3 text-[0.9375rem] leading-[1.5] text-balance whitespace-pre-line text-muted";

/** 맨 앞 포스터: 가장 최근에 열린 편. 공개 순서(content/schedule.ts)에서 저절로 나온다. */
function newCaseSlide(): CarouselSlide | undefined {
  const newest = newestCase(getItems());
  if (!newest) return undefined;
  const { item, fresh } = newest;
  return {
    id: NEW_CASE_ID,
    href: `/t/${item.slug}`,
    // 쉬는 주가 이어져 연 지 오래됐으면 "이번 주"라고 하지 않는다.
    tab: fresh ? "이번 주 새 사건" : "가장 최근 사건",
    cta: "테스트 시작",
    label: `테스트 시작: ${item.title}`,
    main: (
      <>
        <p className={TITLE}>
          <Charge item={item} />
        </p>
        <p className={SUB}>{[item.title, ...(kindOf(item)?.facts(item) ?? [])].join(" · ")}</p>
      </>
    ),
  };
}

const bannerSlide = ({ id, href, tag, title, mark, sub, cta, sealed }: Slide): CarouselSlide => ({
  id,
  href,
  tab: tag,
  cta,
  label: `${cta}: ${sealed ? sub.replace("\n", " ") : title.replace("\n", " ")}`,
  main: (
    <>
      <p className={title.split("\n").every((line) => line.length <= BANNER_LIMIT.titleLine) ? SHORT_TITLE : TITLE}>
        {sealed ? <Redacted item={{ charge: title, chargeMark: mark }} /> : <Charge item={{ charge: title, chargeMark: mark }} />}
      </p>
      <p className={SUB}>{sub}</p>
    </>
  ),
});

/**
 * 홈 맨 위 알림판. 보일 포스터는 빌드 때 서버가 고른다(새 사건, 그 뒤로 content/banners.ts. 홈은 매일 18:05에 다시 만든다).
 * 포스터 속 글은 서버에서 그려 넘기고, 브라우저에는 넘기기와 멈춤만 내려간다. 보일 것이 없으면 그리지 않는다.
 */
export function HomeBanner() {
  const newCase = newCaseSlide();
  const slides = [...(newCase ? [newCase] : []), ...getSlides().map(bannerSlide)];
  return slides.length > 0 && <BannerCarousel slides={slides} />;
}
