/** 기울어진 이중선 도장. 장식이다. 뜻이 있는 글이면 화면 읽기 프로그램에도 읽힌다. */
export function Stamp({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={`pointer-events-none inline-block -rotate-[8deg] rounded-md border-4 border-double border-spicy px-2 text-sm leading-[1.5] font-black tracking-[0.06em] whitespace-nowrap text-spicy-ink ${className}`}>
      {children}
    </span>
  );
}
