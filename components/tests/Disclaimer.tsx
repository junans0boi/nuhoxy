/** 재미로 보는 테스트 안내(목업 `.disc`). 바깥 여백은 쓰는 쪽에서 준다. */
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm leading-[1.6] text-text-muted ${className}`}>
      재미로 보는 테스트이며 의학적·심리학적 진단이 아니에요. 답은 서버에 저장하지 않아요.
    </p>
  );
}
