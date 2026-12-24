import { MARK, SHEET } from "@/components/ui";

/**
 * 질문이 적힌 종이 한 장. 문항 화면이 함께 쓴다.
 * @param label 왼쪽 위의 작은 글. 보통 사건 번호와 편 이름
 * @param mark 오른쪽 위의 점선 딱지
 */
export function QuestionSheet({ label, mark, children }: { label?: React.ReactNode; mark?: string; children: React.ReactNode }) {
  return (
    <div className={`${SHEET} px-[18px] pt-[18px] pb-6`}>
      {(label || mark) && (
        <p className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.8125rem] leading-[1.5] font-bold text-muted tabular-nums">
          <span>{label}</span>
          {mark && <span className={MARK}>{mark}</span>}
        </p>
      )}
      {children}
    </div>
  );
}
