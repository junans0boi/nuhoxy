/**
 * 질문 한 덩어리. 문항 화면이 함께 쓴다. 화면에서 가장 큰 글자가 질문이 되게 상자 없이 놓는다.
 * @param label 질문 위의 작은 글. 보통 사건 번호와 편 이름
 * @param mark 작은 글 뒤에 붙는 한마디. 예: "바로 채점"
 */
export function QuestionSheet({ label, mark, children }: { label?: React.ReactNode; mark?: string; children: React.ReactNode }) {
  return (
    <div className="pt-4 pb-7">
      {(label || mark) && (
        <p className="mb-2.5 flex flex-wrap items-center gap-x-2 text-sm leading-[1.5] font-semibold text-muted tabular-nums">
          {label && <span>{label}</span>}
          {mark && <span>{mark}</span>}
        </p>
      )}
      {children}
    </div>
  );
}
