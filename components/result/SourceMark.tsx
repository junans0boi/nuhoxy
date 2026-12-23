import { Face } from "@/components/Face";
import { GHOST } from "@/lib/face";
import { SITE_HOST } from "@/lib/site";

/**
 * 결과 색 칸 맨 아래의 작은 유령과 주소 한 줄. 저장 버튼 대신 화면을 캡처해 올려도 어디서 했는지 남는다.
 * 저장 이미지에는 맨 아래에 따로 적혀 있다(lib/card/layout.ts).
 */
export function SourceMark() {
  return (
    <p className="mt-4 flex items-center justify-end gap-1.5 text-sm leading-[1.5] font-extrabold">
      <Face face={GHOST} className="w-6" />
      {SITE_HOST}
    </p>
  );
}
