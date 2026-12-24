"use client";

import { useSyncExternalStore } from "react";
import { countdown } from "@/lib/home/countdown";

const subscribe = (changed: () => void) => {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
};
const now = () => Math.floor(Date.now() / 1000);

/** 자리를 잡아 두는 보이지 않는 글자. 두 자리 날까지는 숫자가 바뀌어도 줄이 밀리지 않는다. */
const SIZER = countdown((88 * 86_400 + 88) * 1000);

/**
 * 여는 때까지 남은 시간. 홈은 미리 만든 화면이라 브라우저에서만 센다. 서버와 첫 그림에서는 같은 높이의 빈 줄이다.
 * 여는 때는 바로 위에 글로 있으므로 1초마다 바뀌는 숫자는 화면 읽기 프로그램에 읽히지 않는다.
 */
export function Countdown({ time }: { time: number }) {
  const seconds = useSyncExternalStore(subscribe, now, () => null);
  const left = seconds === null ? null : countdown(time - seconds * 1000);
  return (
    <span aria-hidden="true" className="grid text-[0.9375rem] leading-[1.45] font-extrabold tabular-nums">
      <span className="invisible col-start-1 row-start-1">{SIZER} 남음</span>
      {/* 홈은 여는 때에서 몇 분 뒤에 다시 만들어진다. */}
      <span className="col-start-1 row-start-1">{seconds !== null && (left ? `${left} 남음` : "곧 열려요")}</span>
    </span>
  );
}
