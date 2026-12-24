import { BannerCarousel, type CarouselSlide } from "@/components/BannerCarousel";
import { Charge } from "@/components/case/Charge";
import { Evidence } from "@/components/case/Evidence";
import { Redacted } from "@/components/case/Redacted";
import { kindOf } from "@/kinds/registry";
import { getListed, getSlides } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";
import { BANNER_LIMIT, itemSlugOf, NEW_CASE_ID, type Slide } from "@/lib/home/banners";
import { newestCase } from "@/lib/home/board";

/** 혐의 한 줄처럼 긴 제목 */
const TITLE = "font-title text-[2rem] leading-[1.26] lg:text-[2.75rem]";
/** content/banners.ts에 적은 짧은 두 줄. 줄바꿈을 그대로 살린다. */
const SHORT_TITLE = "font-title text-[2.125rem] leading-[1.22] whitespace-pre-line lg:text-[2.75rem]";
const SUB = "mt-3 text-[0.9375rem] leading-[1.5] text-balance whitespace-pre-line font-medium text-ink/75";

/** 휴대폰에서는 글과 버튼 사이에, 넓은 화면에서는 오른쪽에 크게 */
const ART = "mx-auto w-[min(100%,13rem)] md:w-full";

/** 맨 앞 포스터: 가장 최근에 열린 편. 공개 순서(content/schedule.ts)에서 저절로 나온다. */
function newCaseSlide(): CarouselSlide | undefined {
  const newest = newestCase(getListed());
  if (!newest) return undefined;
  const { item, fresh } = newest;
  return {
    id: NEW_CASE_ID,
    href: `/t/${item.slug}`,
    // 쉬는 주가 이어져 연 지 오래됐으면 "이번 주"라고 하지 않는다.
    tab: fresh ? "이번 주 새 사건" : "가장 최근 사건",
    fill: TOPICS[item.topic].fill,
    art: <Evidence of={item.slug} className={ART} />,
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

/** 편의 그림을 쓰는 알림은 그 편의 slug, 나머지는 알림의 id로 그림을 찾는다. */
const artOf = ({ id, href }: Slide): string => (id === "fortune" ? (itemSlugOf(href) ?? id) : id);

const bannerSlide = (slide: Slide): CarouselSlide => {
  const { id, href, tag, title, mark, sub, cta, topic, sealed } = slide;
  return {
    id,
    href,
    tab: tag,
    cta,
    label: `${cta}: ${sealed ? sub.replace("\n", " ") : title.replace("\n", " ")}`,
    fill: TOPICS[topic].fill,
    // 열리지 않은 편의 증거물은 흐리게 보인다.
    art: <Evidence of={sealed ?? artOf(slide)} className={`${ART} ${sealed ? "blur-[9px]" : ""}`} />,
    main: (
      <>
        <p className={title.split("\n").every((line) => line.length <= BANNER_LIMIT.titleLine) ? SHORT_TITLE : TITLE}>
          {sealed ? <Redacted item={{ charge: title, chargeMark: mark }} /> : <Charge item={{ charge: title, chargeMark: mark }} />}
        </p>
        <p className={SUB}>{sub}</p>
      </>
    ),
  };
};

/**
 * 홈 맨 위 알림판. 보일 포스터는 빌드 때 서버가 고른다(새 사건, 그 뒤로 content/banners.ts. 홈은 매일 18:05에 다시 만든다).
 * 포스터 속 글은 서버에서 그려 넘기고, 브라우저에는 넘기기와 멈춤만 내려간다. 보일 것이 없으면 그리지 않는다.
 */
export function HomeBanner() {
  const newCase = newCaseSlide();
  const slides = [...(newCase ? [newCase] : []), ...getSlides().map(bannerSlide)];
  return slides.length > 0 && <BannerCarousel slides={slides} />;
}
