"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type Challenge, playView, stepOf } from "@/lib/pick/flow";
import { GuessStage } from "./GuessStage";
import { BrokenNotice, DoneNotice } from "./Notice";
import { PickStage } from "./PickStage";
import { SendScreen } from "./SendScreen";
import { type PickData, type Stages, useDevice, useProgress, useReady } from "./state";

/** 주소의 쿼리와 이 기기의 기록에 맞는 화면을 고른다. */
export function PlaySwitch({ item, results }: { item: PickData; results: Stages }) {
  const params = useSearchParams();
  const device = useDevice(item.slug);
  const ready = useReady();
  if (!ready) return null;

  const view = playView(params, device, item.version);
  const step = stepOf(params);
  switch (view.name) {
    case "pick":
      return <PickStage item={item} step={step} device={device} />;
    case "broken":
      return <BrokenNotice item={item} />;
    case "send":
      return <SendScreen key={view.code} item={item} quiz={view.quiz} code={view.code} />;
    case "guess": {
      const { challenge, done } = view;
      return <Guess key={`${challenge.code}${challenge.here}`} item={item} results={results} step={step} challenge={challenge} done={done} />;
    }
  }
}

/** 이미 맞힌 문제를 새로 열었으면 채점표로 보낸다. 채점표에서 뒤로 온 것이면 맞힌 문항을 다시 보여 준다. */
function Guess({ done, ...stage }: { item: PickData; results: Stages; step: number | null; challenge: Challenge; done?: string }) {
  const started = useProgress(`${stage.item.slug}:${stage.challenge.code}`, 2).length > 0;
  // 들어올 때 한 번 정한다. 마지막 문항을 맞힌 순간 채점표로 가는 사이에 화면이 바뀌지 않게 한다.
  const [finished] = useState(done !== undefined && (stage.step === null || !started) ? done : null);
  return finished ? <DoneNotice item={stage.item} results={stage.results} code={finished} /> : <GuessStage {...stage} />;
}
