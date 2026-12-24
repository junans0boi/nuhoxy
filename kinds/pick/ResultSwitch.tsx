"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { buttonClass, SHEET } from "@/components/ui";
import type { CardSpec } from "@/lib/card/layout";
import { countHits, decodeSheet } from "@/lib/pick/code";
import { hitLabel, sheetFor, sheetPath, sheetRole } from "@/lib/pick/flow";
import { stageFor } from "@/lib/content/score";
import { SheetPanel } from "./SheetPanel";
import { type PickData, type Stages, useDevice } from "./state";

/** 지금 보여 줄 채점표. code가 있는데 sheet가 null이면 깨진 링크다. */
function useSheet(item: Pick<PickData, "slug" | "version">, results: Stages, resultKey: string) {
  const device = useDevice(item.slug);
  const params = useSearchParams();
  const code = params.get("s") ?? sheetFor(resultKey, results, device, item.version, params.get("by")) ?? null;
  const found = decodeSheet(code, item.version);
  // 주소의 결과와 코드의 점수가 다르면 어느 쪽도 믿지 않는다.
  const sheet = found && stageFor(results, countHits(found)).key === resultKey ? found : null;
  const role = sheet && sheetRole(sheet, device, item.version);
  // 같은 폰으로 맞힌 직후에는 폰이 아직 친구 손에 있다.
  return { code, sheet, role, handover: role === "owner" && params.get("here") !== null };
}

/** 한 줄 아래의 맞힌 개수. 두 사람이 서로 맞히므로 누구의 점수인지 적는다. 채점표를 저장한 그림과 같은 말이다. */
export function HitLine({ item, results, resultKey, hits }: { item: Pick<PickData, "slug" | "version">; results: Stages; resultKey: string; hits: number }) {
  const { role, handover } = useSheet(item, results, resultKey);
  return hitLabel(hits, handover ? null : role);
}

/** 채점표 링크이거나 보관함에서 연 내 결과면 버튼과 채점표를 붙인다. 광고는 채점표가 없을 때만 둔다. */
export function ResultSwitch({
  item,
  results,
  resultKey,
  card,
  ad,
  children,
}: {
  item: PickData;
  results: Stages;
  resultKey: string;
  card: CardSpec;
  ad: React.ReactNode;
  /** 결과 글 */
  children: React.ReactNode;
}) {
  const { code, sheet, role, handover } = useSheet(item, results, resultKey);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // 버튼을 눌러 그 자리에서 화면이 바뀌면 누른 버튼이 사라진다. 바뀐 내용으로 초점을 옮겨 이어서 읽게 한다.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    panel.current?.focus({ preventScroll: true });
  }, [code, role, handover]);
  const onMove = () => {
    moved.current = true;
  };

  if (code && sheet) {
    if (handover) return <Handover path={sheetPath(item.slug, results, sheet, item.version)} onMove={onMove} />;
    return (
      <>
        <div ref={panel} tabIndex={-1} role="group" aria-label={role === "owner" ? "친구가 내 답을 맞힌 채점표" : "채점표"} className="outline-none">
          <SheetPanel key={code} item={item} results={results} resultKey={resultKey} sheet={sheet} code={code} card={card} onMove={onMove} />
        </div>
        {children}
      </>
    );
  }

  return (
    <>
      <div className={`${SHEET} p-4`}>
        <p className="mb-3 text-center leading-[1.5] font-bold text-balance">
          {code === null ? "친구 답을 맞히면 나오는 결과예요. 친구는 내 답을 몇 개나 맞힐까요?" : "채점표 링크가 중간에 잘렸거나 오래됐어요. 새로 한 판 해 보세요."}
        </p>
        <Link href={`/t/${item.slug}/play`} className={buttonClass("ink")}>
          나도 해 보기
        </Link>
      </div>
      {children}
      {code === null && ad}
    </>
  );
}

/** 옆 친구가 다 맞힌 뒤, 폰을 주인에게 돌려주게 하는 자리. 위에는 친구가 받은 결과가 보인다. */
function Handover({ path, onMove }: { path: string; onMove: () => void }) {
  const router = useRouter();
  return (
    <div className={`${SHEET} px-4 py-6 text-center`}>
      <h2 className="font-title text-[1.625rem]">폰을 주인에게 돌려주세요</h2>
      <p className="mt-2 mb-6 text-lg leading-[1.45] font-bold text-balance">맞히기는 여기까지예요. 다음은 폰 주인 차례예요.</p>
      <button
        type="button"
        onClick={() => {
          onMove();
          router.replace(path);
          window.scrollTo(0, 0);
        }}
        className={buttonClass("ink")}
      >
        폰 돌려받았어요
      </button>
    </div>
  );
}
