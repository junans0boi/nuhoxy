"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { ownScript, WAIT_ATTRIBUTE } from "@/lib/play/store";

const subscribeNever = () => () => {};

/**
 * 결과 화면 아래의 흰 종이. 버튼과 해설이 들어간다.
 *
 * 이 기기에서 나온 결과를 새로 고치면 서버가 그린 "나도 해 보기"가 먼저 보였다가 "친구에게 보내기"로 바뀌고,
 * 쪽지에 "이 답 때문에"가 붙으며 종이가 밀린다. 링크로 온 사람의 첫 그림은 바로 보여야 하므로 서버 그림은 그대로 두고,
 * 그리기 전에 도는 인라인 스크립트가 내 결과일 수 있을 때만 종이를 숨긴다(lib/play/store.ts의 ownScript).
 * 브라우저가 이어받아 누구 것인지 정한 그 그림에서 다시 보인다. 스크립트가 끝내 돌지 않아도 4초 뒤에는 보인다.
 * 화면 안에서 오가면(문항에서 결과로) 스크립트는 돌지 않고 처음부터 브라우저가 그린다.
 */
export function ResultPaper({ slug, resultKey, children }: { slug: string; resultKey: string; children: React.ReactNode }) {
  const paper = useRef<HTMLDivElement>(null);
  // 이어받는 그림에서는 false다. 내 결과인지 읽는 useResultView와 같은 그림에서 true가 된다.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  useLayoutEffect(() => {
    if (hydrated) paper.current?.removeAttribute(WAIT_ATTRIBUTE);
  }, [hydrated]);
  return (
    <div ref={paper} suppressHydrationWarning className="rounded-t-[26px] bg-paper pt-6 pb-12 data-wait:animate-late!">
      <script
        // 브라우저가 그릴 때는 text/plain이라 다시 돌지 않는다. 서버 그림과 달라도 이어받는다.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: ownScript(slug, resultKey) }}
      />
      {children}
    </div>
  );
}
