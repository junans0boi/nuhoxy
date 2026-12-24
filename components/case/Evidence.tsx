import { EVIDENCE_BOX, evidenceMarkup } from "@/lib/design/evidence";

/**
 * 편의 증거물 그림(lib/design/evidence.ts). 꾸밈이라 화면 읽기 프로그램은 건너뛴다. 크기는 쓰는 쪽에서 정한다.
 * @param of 편의 slug나 알림판의 id
 */
export function Evidence({ of, className = "" }: { of: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${EVIDENCE_BOX.width} ${EVIDENCE_BOX.height}`}
      aria-hidden="true"
      className={`block overflow-visible ${className}`}
      dangerouslySetInnerHTML={{ __html: evidenceMarkup(of) }}
    />
  );
}
