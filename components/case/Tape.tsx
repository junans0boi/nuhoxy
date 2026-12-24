/** 사건을 봉한 빗금 테이프. 폭을 가로질러 살짝 기운다. 부모가 overflow-hidden이어야 한다. 장식이지만 글은 읽힌다. */
export function Tape({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <p className={`hazard -mx-3 flex -rotate-[1.6deg] justify-center ${className}`}>
      <span className="bg-hi px-3 py-1.5 text-center text-[0.9375rem] leading-[1.4] font-black tracking-[-0.02em] text-ink">{children}</span>
    </p>
  );
}
