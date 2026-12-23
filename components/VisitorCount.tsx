"use client";

import { useEffect, useState } from "react";
import { dailyVisitCounted } from "@/lib/analytics/track";
import { parseVisitors, visitorParts, type Visitors } from "@/lib/analytics/visitors";

/** 하루 접속자 셈이 늦어지면 더 기다리지 않고 묻는다. */
const WAIT_MS = 3000;

/** 자리를 잡아 두는 보이지 않는 글자. 이만큼 큰 숫자까지는 받아 와도 줄 높이가 바뀌지 않는다. */
const SIZER: Visitors = { today: 88_888, total: 888_888 };

function Line({ visitors }: { visitors: Visitors }) {
  const [today, total] = visitorParts(visitors);
  return (
    <>
      {/* 좁은 화면에서는 가운뎃점 앞뒤에서만 줄을 바꾼다. 화면 읽기 프로그램은 "접속자 오늘 3명, 누적 1,204명"으로 읽는다. */}
      <span className="sr-only">접속자 </span>
      <span className="inline-block">{today}</span>
      <span aria-hidden="true"> · </span>
      <span className="sr-only">, </span>
      <span className="inline-block">{total}</span>
    </>
  );
}

/**
 * 홈 판 아래의 "오늘 N명 · 누적 M명". 홈은 미리 만든 화면이라 열린 뒤 받아 온다.
 * 받기 전과 실패했을 때는 같은 높이의 빈 줄로 남아 아래가 밀리지 않는다.
 */
export function VisitorCount() {
  const [visitors, setVisitors] = useState<Visitors | null>(null);

  useEffect(() => {
    let live = true;
    const waited = new Promise<void>((done) => setTimeout(done, WAIT_MS));
    Promise.race([dailyVisitCounted(), waited])
      .then(() => fetch("/api/visitors", { referrerPolicy: "no-referrer" }))
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        const parsed = parseVisitors(body);
        if (live && parsed) setVisitors(parsed);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <p className="text-muted grid px-[18px] pt-6 text-center text-sm leading-normal lg:px-10">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        <Line visitors={SIZER} />
      </span>
      <span className="col-start-1 row-start-1">{visitors && <Line visitors={visitors} />}</span>
    </p>
  );
}
