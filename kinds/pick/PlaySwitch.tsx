"use client";

import { useSearchParams } from "next/navigation";
import { playView } from "@/lib/pick/flow";
import { GuessStage } from "./GuessStage";
import { BrokenNotice, DoneNotice } from "./Notice";
import { PickStage } from "./PickStage";
import { SendScreen } from "./SendScreen";
import { type PickData, type Stages, useDevice, useProgress } from "./state";

/** 주소의 쿼리와 이 기기의 기록에 맞는 화면을 고른다. */
export function PlaySwitch({ item, results }: { item: PickData; results: Stages }) {
  const params = useSearchParams();
  const device = useDevice(item.slug);
  const view = playView(params, device, item.version);
  const step = Math.max(0, Number(params.get("q") ?? 1) - 1) || 0;

  const guessing = view.name === "guess" ? view.challenge : null;
  // 이 탭에서 맞히던 중이면 이어서 하고, 새로 열었는데 이미 맞힌 문제면 채점표로 보낸다.
  const started = useProgress(`${item.slug}:${guessing?.code}`, 2).length > 0;

  switch (view.name) {
    case "pick":
      return <PickStage item={item} step={step} device={device} />;
    case "broken":
      return <BrokenNotice item={item} />;
    case "send":
      return <SendScreen key={view.code} item={item} quiz={view.quiz} code={view.code} />;
    case "guess":
      if (view.done && !started) return <DoneNotice item={item} results={results} code={view.done} />;
      return <GuessStage key={`${view.challenge.code}${view.challenge.here}`} item={item} results={results} step={step} challenge={view.challenge} />;
  }
}
