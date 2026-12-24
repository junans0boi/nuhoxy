/** "나 ○○ VS 친구 ○○". 친구 결과를 아직 모르면 물음표를 적는다. 글자를 키워 칸이 좁아지면 위아래로 놓인다. */
export function VersusSides({ me, friend }: { me: string; friend?: string }) {
  const side = "min-w-0 flex-[1_1_6rem] rounded-xl px-3 py-2.5 leading-[1.35]";
  const name = "text-sm font-bold text-muted";
  return (
    <ul className="flex flex-wrap items-stretch gap-2 text-left">
      <li className={`${side} bg-hi-soft`}>
        <p className={name}>나</p>
        <p className="font-extrabold text-balance">{me}</p>
      </li>
      <li aria-hidden="true" className="mx-auto self-center text-[0.8125rem] font-extrabold text-muted">
        VS
      </li>
      <li className={`${side} ${friend ? "bg-desk" : "border-[1.5px] border-dashed border-muted/60"}`}>
        <p className={name}>친구</p>
        <p className="font-extrabold text-balance">{friend ?? "?"}</p>
      </li>
    </ul>
  );
}
