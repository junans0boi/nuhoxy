import { faceSvg } from "@/lib/face";
import type { Face as FaceSpec } from "@/lib/content/types";

/**
 * 도형 얼굴. 크기는 className으로 정한다(예: "w-40"). 장식이라 화면 읽기 프로그램은 건너뛴다.
 */
export function Face({ face, className = "" }: { face: FaceSpec; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block aspect-square flex-none [&>svg]:block [&>svg]:size-full ${className}`}
      // faceSvg는 정해진 도형 조합만 만든다. 바깥에서 받은 글이 들어가지 않는다.
      dangerouslySetInnerHTML={{ __html: faceSvg(face) }}
    />
  );
}
