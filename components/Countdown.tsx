"use client";

import { useSyncExternalStore } from "react";
import { countdownParts } from "@/lib/home/countdown";

const subscribe = (changed: () => void) => {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
};
const now = () => Math.floor(Date.now() / 1000);

/** 숫자가 들어오기 전에 같은 자리를 잡아 두는 값. 보이지 않는다. */
const SIZER = countdownParts((8 * 86_400 + 8) * 1000)!;

/**
 * 여는 때까지 남은 시간. 홈은 미리 만든 화면이라 브라우저에서만 센다. 서버와 첫 그림에서는 같은 크기의 빈자리다.
 * 여는 때는 바로 위에 글로 있으므로 1초마다 바뀌는 숫자는 화면 읽기 프로그램에 읽히지 않는다.
 */
export function Countdown({ time }: { time: number }) {
  const seconds = useSyncExternalStore(subscribe, now, () => null);
  const parts = seconds === null ? null : countdownParts(time - seconds * 1000);
  return (
    <div aria-hidden="true" className="mt-5 flex flex-wrap items-baseline gap-x-2.5 leading-none font-bold tabular-nums">
      {/* 홈은 여는 때에서 몇 분 뒤에 다시 만들어진다. */}
      {seconds !== null && !parts ? (
        <span className="text-[1.875rem] leading-none">곧 열려요</span>
      ) : (
        (parts ?? SIZER).map(({ value, unit }) => (
          <span key={unit} className={`whitespace-nowrap ${parts ? "" : "invisible"}`}>
            <span className="text-[min(1.875rem,9vw)] tracking-[-0.03em]">{value}</span>
            <span className="ml-0.5 text-sm font-medium text-paper/75">{unit}</span>
          </span>
        ))
      )}
    </div>
  );
}
