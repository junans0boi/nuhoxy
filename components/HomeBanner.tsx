import { BannerCarousel } from "@/components/BannerCarousel";
import { Face } from "@/components/Face";
import { getSlides } from "@/lib/content/registry";
import { COLORS } from "@/lib/content/types";
import type { Slide } from "@/lib/home/banners";

/**
 * 얼굴 자리. 첫 얼굴이 맨 오른쪽에 가장 크게, 둘째는 그 왼쪽 앞에, 셋째는 오른쪽 위에 작게 기울어 붙는다.
 * 크기는 포스터 너비(cqw)를 따라가고, 화면 비율이 넓어지는 sm, lg에서 줄인다. 아래로 조금 빠져나가 칸 밖을 내다본다.
 */
const FACE_SLOTS = [
  "right-[2cqw] bottom-[-6cqw] z-[3] w-[34cqw] rotate-[8deg] sm:right-[3cqw] sm:bottom-[-5cqw] sm:w-[27cqw] lg:bottom-[-4cqw] lg:w-[22cqw]",
  "right-[25cqw] bottom-[-3cqw] z-[4] w-[17cqw] -rotate-[12deg] sm:right-[23cqw] sm:w-[15cqw] lg:right-[21cqw] lg:bottom-[-3cqw] lg:w-[13.5cqw]",
  "right-[2cqw] top-[3cqw] z-[1] w-[12cqw] rotate-[14deg] sm:w-[9cqw] lg:top-[2cqw] lg:w-[7cqw]",
];

/** 포스터 한 장. 링크와 넘기기는 BannerCarousel이 맡고, 여기는 그림만 그린다. 바탕 위 글자는 늘 ink */
function Poster({ slide }: { slide: Slide }) {
  return (
    <>
      {/* 높이를 잡는 투명한 칸. 글자를 키워 넘치면 칸이 글자만큼 길어진다(가로로는 넘치지 않는다). */}
      <span aria-hidden="true" className="col-start-1 row-start-1 block aspect-[2/1] sm:aspect-[3/1] lg:aspect-[4/1]" />
      {/* 얼굴 뒤의 큰 동그라미와 띠. 색만 조금 밝힌다. */}
      <span
        aria-hidden="true"
        className="absolute top-[-18cqw] right-[-10cqw] aspect-square w-[62cqw] rounded-full bg-paper/30 sm:top-[-14cqw] sm:w-[44cqw] lg:top-[-12cqw] lg:w-[34cqw]"
      />
      <span aria-hidden="true" className="absolute bottom-[14%] left-[-4%] h-[18%] w-[70%] -rotate-[4deg] bg-paper/20" />
      {slide.faces.map((face, i) => (
        <Face key={i} face={face} className={`sticker absolute ${FACE_SLOTS[i]}`} />
      ))}
      <span className="relative z-10 col-start-1 row-start-1 flex max-w-[58%] flex-col justify-center py-[3.5cqw] pl-[5cqw] @max-[300px]:py-[2.8cqw] sm:py-[3cqw] sm:pl-[4.5cqw] lg:max-w-[60%] lg:py-[2cqw] lg:pl-[3.5cqw]">
        {slide.tag && (
          <span className="sticker-box mb-[1.8cqw] self-start -rotate-3 rounded-full whitespace-nowrap border-[2.5px] border-ink bg-paper px-2.5 text-[0.8125rem] leading-[1.45] font-extrabold [--cut:3px] sm:mb-[1.4cqw] lg:mb-[1.2cqw] lg:px-3.5 lg:text-lg">
            {slide.tag}
          </span>
        )}
        <span className="font-title block text-[clamp(1.5rem,9cqw,2.75rem)] leading-[1.08] text-balance sm:text-[clamp(1.5rem,6.6cqw,3.5rem)] lg:text-[clamp(3rem,6.2cqw,6rem)]">
          {slide.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
        <span className="mt-[1.6cqw] block text-[0.875rem] leading-[1.3] font-bold text-balance @max-[300px]:text-[0.8125rem] sm:mt-[1.4cqw] sm:text-base lg:mt-[1.2cqw] lg:text-[1.375rem]">
          {slide.sub}
        </span>
      </span>
    </>
  );
}

/**
 * 홈 맨 위 알림판. 보일 포스터는 빌드 때 서버가 고른다(content/banners.ts, 홈은 매일 18:05에 다시 만든다).
 * 포스터는 서버에서 그려 넘기고, 브라우저에는 넘기기와 멈춤만 내려간다. 보일 포스터가 없으면 그리지 않는다.
 */
export function HomeBanner() {
  const slides = getSlides();
  if (slides.length === 0) return null;
  return (
    <BannerCarousel
      slides={slides.map((slide) => ({
        id: slide.id,
        href: slide.href,
        background: COLORS[slide.color],
        poster: <Poster slide={slide} />,
      }))}
    />
  );
}
