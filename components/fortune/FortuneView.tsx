"use client";

import { useRef, useState } from "react";
import { AdSlot } from "@/components/AdSlot";
import { SECONDARY_BUTTON } from "@/components/CopyButton";
import { ShareActions } from "@/components/ShareActions";
import { track } from "@/lib/analytics/track";
import { daysInMonth, FORTUNE_YEAR, MAX_BIRTH_YEAR, MIN_BIRTH_YEAR, readFortune, type Fortune } from "@/lib/fortune";

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const YEARS = range(MIN_BIRTH_YEAR, MAX_BIRTH_YEAR).reverse();
const MONTHS = range(1, 12);

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: number[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={`태어난 ${label}`}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-h-14 w-full rounded-lg border border-field-border bg-surface px-3 text-base"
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
    setFortune(result);
    track("complete", "fortune");
    window.scrollTo(0, 0);
  }

  function reset() {
    setYear("");
    setMonth("");
    setDay("");
    setFortune(null);
    started.current = false;
    window.scrollTo(0, 0);
  }

  const disclaimer = (
    <p className="text-center text-xs leading-5 text-text-muted">
      재미로 보는 오락용 운세이며 미래를 예측하지 않아요.
      <br />
      생년월일은 이 기기 안에서만 계산하고, 보내거나 저장하지 않아요.
    </p>
  );

  if (!fortune) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="text-7xl" aria-hidden>
            🔮
          </p>
          <h1 className="mt-6 text-3xl leading-tight font-extrabold">
            너 혹시 {FORTUNE_YEAR}년에
            <br />
            대박 날 줄 알아?
          </h1>
          <p className="mt-4 leading-7 text-text-muted">생년월일을 고르면 총운·돈·일·연애를 봐 줄게.</p>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-bold">생년월일 (양력)</legend>
          <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
            <Select label="년" value={year} options={YEARS} onChange={pick(setYear)} />
            <Select label="월" value={month} options={MONTHS} onChange={pick(setMonth)} />
            <Select label="일" value={selectedDay} options={days} onChange={pick(setDay)} />
          </div>
        </fieldset>
        <button
          type="button"
          onClick={show}
          disabled={!complete}
          className="mt-4 mb-4 min-h-14 w-full rounded-lg bg-accent px-4 text-lg font-extrabold text-bg disabled:opacity-50"
        >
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

  return (
    <>
      <article className="rounded-2xl border-2 bg-surface px-5 py-8" style={{ borderColor: overall.color }}>
        <div className="text-center">
          <p className="text-sm text-text-muted">{FORTUNE_YEAR} 신년운세</p>
          <p className="mt-4 text-7xl" aria-hidden>
            {overall.emoji}
          </p>
          <p className="mt-4 text-sm font-bold" style={{ color: overall.color }}>
            총운
          </p>
          <h1 className="mt-1 text-3xl font-extrabold">{overall.title}</h1>
          <p className="mt-4 leading-7 text-text-muted">{overall.text}</p>
        </div>
        <dl className="mt-6 flex flex-col gap-3">
          {sections.map(([label, line]) => (
            <div key={label} className="rounded-lg border border-border p-4">
              <dt className="text-sm font-bold" style={{ color: overall.color }}>
                {label}
              </dt>
              <dd className="mt-1 font-extrabold">{line.short}</dd>
              <dd className="mt-1 text-sm leading-6 text-text-muted">{line.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-center text-lg font-extrabold" style={{ color: overall.color }}>
          “{punchline}”
        </p>
      </article>

      <div className="mt-6 flex flex-col gap-3">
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
      <div className="mt-6">{disclaimer}</div>
      <AdSlot />
    </>
  );
}
