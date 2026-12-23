"use client";

import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics/track";

/** 다음 포스터로 넘어가기까지(ms) */
const INTERVAL = 4500;
/** 손으로 밀고 나서 멈춘 자리를 읽기까지 기다리는 시간(ms) */
const SETTLE = 120;

export interface CarouselSlide {
  id: string;
  href: string;
  /** 포스터 바탕색. 넘어가는 동안 칸 사이가 비어 보이지 않게 칸에도 칠한다. */
  background: string;
  /** 서버에서 그린 포스터 */
  poster: ReactNode;
}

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
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: reduced ? "instant" : "smooth" });
    setIndex(next);
    return next;
  };

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const el = trackRef.current;
      if (!el) return;
      const next = (index + 1) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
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
      if (el && el.clientWidth > 0) setIndex(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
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
    <section
      aria-roledescription="carousel"
      aria-label="알림판"
      onKeyDown={onKeyDown}
      className="mx-auto w-full max-w-[1440px] px-[18px] pt-1 pb-3 lg:px-10 lg:pt-2 lg:pb-6"
    >
      <div
        className="sticker-box overflow-hidden rounded-[22px] border-[3px] border-ink lg:rounded-[28px]"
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
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${count}개 중 ${i + 1}번째`}
              aria-hidden={i !== index}
              className="flex w-full flex-none snap-start snap-always"
              style={{ background: slide.background }}
            >
              <Link
                ref={(el) => {
                  links.current[i] = el;
                }}
                href={slide.href}
                tabIndex={i === index ? 0 : -1}
                onClick={() => track("banner_click", slide.id)}
                className="relative grid w-full grid-cols-1 overflow-hidden no-underline @container focus-visible:-outline-offset-6"
              >
                {slide.poster}
              </Link>
            </div>
          ))}
        </div>
      </div>
      {count > 1 && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="-ml-2.5 flex flex-wrap">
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
                className="group grid size-11 place-items-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2.5 rounded-full border-2 border-ink transition-[width,background-color] duration-200 motion-reduce:transition-none ${i === index ? "w-6 bg-ink" : "w-2.5 bg-paper group-hover:bg-line"}`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-controls="home-banner-slides"
            aria-label={playing ? "자동 넘기기 멈추기" : "자동 넘기기 켜기"}
            onClick={() => setChoice(!playing)}
            className="-mr-1.5 grid size-11 flex-none place-items-center rounded-full hover:bg-soft"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[26px]">
              <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
              {playing ? (
                <path d="M9.5 8v8M14.5 8v8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              ) : (
                <path d="M10 7.8v8.4l6.6-4.2z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              )}
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
