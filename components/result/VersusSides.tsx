/** "나 ○○ VS 친구 ○○". 친구 결과를 아직 모르면 물음표를 적는다. 글자를 키워 칸이 좁아지면 위아래로 놓인다. */
export function VersusSides({ me, friend }: { me: string; friend?: string }) {
  const side = "min-w-0 flex-[1_1_6rem] rounded-[14px] px-4 py-3 leading-[1.35]";
  const name = "text-sm text-muted";
  return (
    <ul className="flex flex-wrap items-stretch gap-2 text-left">
      <li className={`${side} bg-hi-soft`}>
        <p className={name}>나</p>
        <p className="font-bold text-balance">{me}</p>
      </li>
      <li aria-hidden="true" className="mx-auto self-center text-sm font-semibold text-muted">
        VS
      </li>
      <li className={`${side} bg-soft`}>
        <p className={name}>친구</p>
        <p className="font-bold text-balance">{friend ?? "?"}</p>
      </li>
    </ul>
  );
}
