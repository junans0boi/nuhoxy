"use client";

import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass, GHOST } from "@/components/ui";
import { track } from "@/lib/analytics/track";

/** 다음 포스터로 넘어가기까지(ms) */
const INTERVAL = 4500;
/** 손으로 밀고 나서 멈춘 자리를 읽기까지 기다리는 시간(ms) */
const SETTLE = 120;

export interface CarouselSlide {
  id: string;
  href: string;
  /** 제목 위의 짧은 글 */
  tab: string;
  /** 서버에서 그린 제목과 아랫줄 */
  main: ReactNode;
  /** 판의 색과 증거물 그림 */
  fill: string;
  art: ReactNode;
  /** 버튼 글과, 무엇의 버튼인지까지 읽어 주는 이름 */
  cta: string;
  label: string;
}

const ICON_BUTTON = `${GHOST} text-muted! px-0! hover:text-ink!`;
const STEPS = [
  { step: -1, label: "이전 포스터", path: "M14.5 6l-6 6 6 6" },
  { step: 1, label: "다음 포스터", path: "M9.5 6l6 6-6 6" },
];

/** i번째 포스터를 왼쪽에 맞추는 스크롤 자리. 다음 포스터가 옆에서 내다보게 포스터가 칸보다 좁아서 칸 너비로 세지 않는다. */
const leftOf = (track: HTMLElement, i: number): number => {
  const slide = (at: number) => track.children[at] as HTMLElement;
  return slide(i).offsetLeft - slide(0).offsetLeft;
};

/** 지금 스크롤 자리에서 가장 가까운 포스터 */
const nearest = (track: HTMLElement, count: number): number => {
  const gap = (i: number) => Math.abs(leftOf(track, i) - track.scrollLeft);
  let best = 0;
  for (let i = 1; i < count; i++) if (gap(i) < gap(best)) best = i;
  return best;
};

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (changed: () => void) => {
  const query = window.matchMedia(REDUCE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};
const subscribeVisibility = (changed: () => void) => {
  document.addEventListener("visibilitychange", changed);
  return () => document.removeEventListener("visibilitychange", changed);
};

/**
 * 가로로 넘기는 알림판. 손으로는 CSS 스크롤 스냅으로 밀고, 스크립트는 자동 넘김과 점만 맡는다.
 * 자동 넘김은 멈춤 버튼으로 끄고, 포스터 위에 마우스나 손가락, 키보드 포커스가 있을 때, 탭이 가려졌을 때,
 * 움직임 줄이기를 켠 기기에서는(버튼으로 켜기 전까지) 돌지 않는다.
 * 보이는 포스터만 탭으로 닿고 화면 읽기 프로그램에 읽힌다. 왼쪽, 오른쪽 화살표로 넘긴다.
 * 휴대폰에서는 다음 포스터가 오른쪽에서 조금 내다본다. 누르는 것은 포스터마다 버튼 하나이고 그 자리가 포스터 전체로 넓어진다.
 */
export function BannerCarousel({ slides }: { slides: readonly CarouselSlide[] }) {
  const count = slides.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [index, setIndex] = useState(0);
  /** 멈춤 버튼으로 고른 것. 고르기 전에는 움직임 줄이기 설정을 따른다. */
  const [choice, setChoice] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  /** 손가락이 포스터에 닿아 있는 동안. 미는 중에 저절로 넘어가지 않게 */
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCE).matches, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const playing = choice ?? !reduced;
  const running = count > 1 && playing && !hovered && !held && !focused && !hidden;

  /** i번째 포스터로. 끝에서 다음은 처음이다. */
  const go = (to: number): number => {
    const next = (to + count) % count;
    const el = trackRef.current;
    if (el) el.scrollTo({ left: leftOf(el, next), behavior: reduced ? "instant" : "smooth" });
    setIndex(next);
    return next;
  };

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const el = trackRef.current;
      if (!el) return;
      const next = (index + 1) % count;
      el.scrollTo({ left: leftOf(el, next), behavior: "smooth" });
      setIndex(next);
    }, INTERVAL);
    return () => clearTimeout(timer);
  }, [running, index, count]);

  useEffect(() => () => clearTimeout(settle.current), []);

  /** 손으로 밀었을 때. 스크롤이 멈춘 자리에서 지금 포스터를 정한다. */
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = trackRef.current;
      if (el && el.clientWidth > 0) setIndex(nearest(el, count));
    }, SETTLE);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined || count < 2) return;
    event.preventDefault();
    const next = go(index + step);
    // 포커스가 있던 줄(포스터나 점)을 따라 옮긴다. 보이지 않게 될 포스터에 포커스가 남지 않게
    const list = links.current.includes(document.activeElement as HTMLAnchorElement) ? links.current : dots.current;
    list[next]?.focus({ preventScroll: true });
  };

  if (count === 0) return null;
  return (
    <section aria-roledescription="carousel" aria-label="알림판" onKeyDown={onKeyDown}>
      <div
        onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onTouchStart={() => setHeld(true)}
        onTouchEnd={() => setHeld(false)}
        onTouchCancel={() => setHeld(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <div
          ref={trackRef}
          id="home-banner-slides"
          onScroll={onScroll}
          aria-live={running ? "off" : "polite"}
          className="flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none] lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${count}개 중 ${i + 1}번째`}
              aria-hidden={i !== index}
              className={`relative flex flex-none snap-start snap-always ${count > 1 ? "w-[calc(100%-1rem)] lg:w-full" : "w-full"}`}
            >
              <div
                className="grid w-full grid-cols-1 content-between gap-5 rounded-[26px] p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:gap-x-10 md:px-12 md:py-9"
                style={{ backgroundColor: slide.fill }}
              >
                <div className="min-w-0 md:self-end">
                  <p className="mb-2 text-sm font-bold text-ink/75">{slide.tab}</p>
                  {slide.main}
                </div>
                <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">{slide.art}</div>
                <Link
                  ref={(el) => {
                    links.current[i] = el;
                  }}
                  href={slide.href}
                  tabIndex={i === index ? 0 : -1}
                  aria-label={slide.label}
                  onClick={() => track("banner_click", slide.id)}
                  className={`${buttonClass("ink")} flex-wrap px-2! after:absolute after:inset-0 after:content-[''] md:w-[14rem]! md:self-start`}
                >
                  {slide.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
      {count > 1 && (
        <div className="mt-1 flex items-center justify-between gap-2 px-5 pb-1 lg:px-0">
          {/* 점의 자리는 높이 44px, 너비 32px이다. 밀기와 화살표로도 넘길 수 있다. */}
          <div className="-ml-1 flex min-w-0 flex-1 flex-wrap">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                ref={(el) => {
                  dots.current[i] = el;
                }}
                type="button"
                aria-label={`${i + 1}번째 포스터 보기`}
                aria-current={i === index ? "true" : undefined}
                aria-controls="home-banner-slides"
                onClick={() => go(i)}
                className="group grid h-11 max-w-8 min-w-6 flex-1 place-items-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none ${i === index ? "w-4 bg-ink" : "w-1.5 bg-ink/25 group-hover:bg-ink"}`}
                />
              </button>
            ))}
          </div>
          <div className="flex flex-none">
            <button
              type="button"
              aria-controls="home-banner-slides"
              aria-label={playing ? "자동 넘기기 멈추기" : "자동 넘기기 켜기"}
              onClick={() => setChoice(!playing)}
              className={ICON_BUTTON}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
                {playing ? (
                  <path d="M9 7v10M15 7v10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                ) : (
                  <path d="M8.5 6.5v11l8.5-5.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                )}
              </svg>
            </button>
            {/* 손으로 밀 수 없는 넓은 화면에서만 */}
            {STEPS.map(({ step, label, path }) => (
              <button
                key={label}
                type="button"
                aria-controls="home-banner-slides"
                aria-label={label}
                onClick={() => go(index + step)}
                className={`${ICON_BUTTON} max-lg:hidden`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={path} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
