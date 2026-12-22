import { Suspense } from "react";
import type { PickItem } from "@/lib/content/types";
import { PlaySwitch } from "./PlaySwitch";
import { Waiting } from "./QuestionScreen";

export function Play({ item }: { item: PickItem }) {
  const { slug, title, shareText, color, face, version, questions, results } = item;
  return (
    // 미리 만든 페이지는 쿼리를 모른다. 내 문제인지 친구 문제인지 알기 전까지는 얼굴과 제목만 둔다.
    <Suspense fallback={<Waiting title={title} color={color} face={face} />}>
      <PlaySwitch
        item={{ slug, shareText, color, face, version, questions }}
        // 결과 글은 결과 화면에만 있으면 된다.
        results={results.map(({ key, min }) => ({ key, min }))}
      />
    </Suspense>
  );
}
