"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdSlot } from "@/components/AdSlot";
import { EmojiTile } from "@/components/EmojiTile";
import { FIELD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui";
import { mixWithWhite, RESULT_CARD_MIX } from "@/lib/color";
import { ShareActions } from "@/components/ShareActions";
import { track } from "@/lib/analytics/track";
import { daysInMonth, FORTUNE_YEAR, MAX_BIRTH_YEAR, MIN_BIRTH_YEAR, readFortune, type Fortune } from "@/lib/fortune";
import { SITE_NAME } from "@/lib/site";

/** 홈 목록과 같은 운세 색. 입력 화면의 이모지 칸에만 쓴다. */
const FORTUNE_COLOR = "#A78BFA";

function BackLink() {
  return (
    <Link
      href="/"
      className="-ml-1.5 inline-flex min-h-11 items-center rounded-lg px-1.5 text-[15px] font-semibold text-text-muted transition-colors duration-[120ms] hover:text-text-primary"
    >
      ← {SITE_NAME}
    </Link>
  );
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const YEARS = range(MIN_BIRTH_YEAR, MAX_BIRTH_YEAR).reverse();
const MONTHS = range(1, 12);

function Select({
  label,
  value,
  options,
  onChange,
  ref,
}: {
  label: string;
  value: string;
  options: number[];
  onChange: (value: string) => void;
  ref?: React.Ref<HTMLSelectElement>;
}) {
  return (
    <select
      ref={ref}
      aria-label={`태어난 ${label}`}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${FIELD} min-h-[50px] cursor-pointer px-3`}
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
          {label}
        </option>
      ))}
    </select>
  );
}

/**
 * 입력과 결과를 한 화면에서 바꿔 보여 준다.
 * 생년월일은 이 컴포넌트의 상태에만 있다(D10). 주소·요청·저장소·측정에 넣지 않으며,
 * 스크립트가 준비되기 전에 주소로 전송되지 않도록 <form>과 name을 쓰지 않는다.
 */
export function FortuneView() {
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [fortune, setFortune] = useState<Fortune | null>(null);
  const started = useRef(false);
  // 입력과 결과가 바뀌면 버튼이 사라지므로 키보드 포커스를 새 화면의 시작으로 옮긴다.
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const yearSelect = useRef<HTMLSelectElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    (fortune ? resultHeading.current : yearSelect.current)?.focus({ preventScroll: true });
  }, [fortune]);

  const days = range(1, month ? daysInMonth(Number(year || 2000), Number(month)) : 31);
  // 달이나 해를 바꿔 없는 날짜가 되면 고르지 않은 것으로 본다.
  const selectedDay = days.includes(Number(day)) ? day : "";
  const complete = year !== "" && month !== "" && selectedDay !== "";

  const pick = (setter: (value: string) => void) => (value: string) => {
    if (!started.current) {
      started.current = true;
      track("start", "fortune");
    }
    setter(value);
  };

  function show() {
    const result = readFortune({ year: Number(year), month: Number(month), day: Number(selectedDay) });
    if (!result) return;
    moved.current = true;
    setFortune(result);
    track("complete", "fortune");
    window.scrollTo(0, 0);
  }

  function reset() {
    setYear("");
    setMonth("");
    setDay("");
    moved.current = true;
    setFortune(null);
    started.current = false;
    window.scrollTo(0, 0);
  }

  const disclaimer = (
    <p className="text-[13px] leading-[1.6] text-text-muted">
      재미로 보는 오락용 운세이며 미래를 예측하지 않아요.
      <br />
      생년월일은 이 기기 안에서만 계산하고, 보내거나 저장하지 않아요.
    </p>
  );

  if (!fortune) {
    return (
      <div className="mx-auto max-w-[640px] animate-fade px-5 pt-6 pb-12 lg:px-0 lg:pt-10">
        <BackLink />
        <div className="mt-6">
          <EmojiTile emoji="🔮" color={FORTUNE_COLOR} size={64} />
          <h1 className="mt-5 text-[28px] leading-[1.3] font-extrabold tracking-[-0.02em] lg:text-[34px]">
            너 혹시 {FORTUNE_YEAR}년에
            <br />
            대박 날 줄 알아?
          </h1>
          <p className="mt-3 text-[17px] leading-[1.7]">생년월일을 고르면 총운·돈·일·연애를 봐 줄게.</p>
        </div>
        <fieldset className="mt-10 border-t border-border pt-8">
          <legend className="float-left mb-3 w-full font-bold">생년월일 (양력)</legend>
          <div className="clear-both grid grid-cols-[1.4fr_1fr_1fr] gap-2">
            <Select ref={yearSelect} label="년" value={year} options={YEARS} onChange={pick(setYear)} />
            <Select label="월" value={month} options={MONTHS} onChange={pick(setMonth)} />
            <Select label="일" value={selectedDay} options={days} onChange={pick(setDay)} />
          </div>
        </fieldset>
        <button type="button" onClick={show} disabled={!complete} className={`${PRIMARY_BUTTON} mt-4 mb-4`}>
          운세 보기
        </button>
        {disclaimer}
      </div>
    );
  }

  const { overall, money, work, love, punchline } = fortune;
  const sections = [
    ["💰 돈", money],
    ["💼 일", work],
    ["💘 연애", love],
  ] as const;

  // 결과 화면과 같은 짜임: PC는 왼쪽 카드, 오른쪽 설명과 공유. 모바일은 한 단
  return (
    <div className="mx-auto max-w-[640px] animate-fade px-5 pt-6 pb-12 lg:max-w-[1040px] lg:px-8 lg:pt-9">
      <BackLink />
      <div className="mt-4 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-14">
        <article
          className="animate-lift rounded-[18px] px-6 py-9 text-center lg:sticky lg:top-[100px]"
          style={{ backgroundColor: mixWithWhite(overall.color, RESULT_CARD_MIX) }}
        >
          <p className="text-sm font-semibold text-text-muted">{FORTUNE_YEAR} 신년운세</p>
          <span
            aria-hidden
            className="mx-auto mt-5 grid size-[104px] place-items-center rounded-[28px] bg-bg text-[56px] leading-none"
          >
            {overall.emoji}
          </span>
          <p className="mt-5 text-sm font-bold">총운</p>
          <h1 ref={resultHeading} tabIndex={-1} className="mt-1 text-[28px] leading-[1.3] font-extrabold tracking-[-0.025em]">{overall.title}</h1>
          <p className="mt-4 text-[15px] leading-[1.7]">{overall.text}</p>
          <p className="mt-5 text-[17px] leading-[1.55] font-bold">“{punchline}”</p>
        </article>

        <div className="mt-8 lg:mt-0 lg:max-w-[560px]">
          <ul className="divide-y divide-border border-y border-border">
            {sections.map(([label, line]) => {
              const [emoji, name] = label.split(" ");
              return (
                <li key={label} className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3.5 py-4">
                  <EmojiTile emoji={emoji} color={overall.color} size={44} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-muted">{name}</p>
                    <p className="mt-0.5 text-[17px] leading-[1.45] font-bold">{line.short}</p>
                    <p className="mt-1 text-[15px] leading-[1.7]">{line.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 flex flex-col gap-3">
            <ShareActions
              slug="fortune"
              shareUrl="/fortune"
              shareText={`내 ${FORTUNE_YEAR} 총운은 ‘${overall.title}’. 너는?`}
              fileName={`nuhoxy-fortune-${FORTUNE_YEAR}`}
              card={{
                eyebrow: `${FORTUNE_YEAR} 신년운세`,
                emoji: overall.emoji,
                title: overall.title,
                description: sections.map(([label, line]) => `${label.slice(label.indexOf(" ") + 1)} · ${line.short}`).join("\n"),
                punchline,
                color: overall.color,
              }}
            />
            <button type="button" onClick={reset} className={SECONDARY_BUTTON}>
              다른 생년월일로 보기
            </button>
          </div>
          <div className="mt-4">{disclaimer}</div>
          <AdSlot />
        </div>
      </div>
    </div>
  );
}
