/** 칸으로 나눈 사실 몇 개. 예: 문항 10, 걸리는 시간 1분. 실제로 아는 것만 적는다. */
export function Facts({ facts }: { facts: readonly { name: string; value: string }[] }) {
  return (
    <dl className="flex flex-wrap border-y border-line">
      {facts.map(({ name, value }, i) => (
        <div key={name} className={`min-w-[4.25rem] flex-1 py-2.5 ${i > 0 ? "border-l border-line pl-3" : ""}`}>
          <dt className="text-xs font-semibold text-muted">{name}</dt>
          <dd className="font-extrabold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
