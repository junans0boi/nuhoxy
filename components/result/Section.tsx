/** 판정서 아래의 제목이 붙은 한 칸. 상자에 넣지 않고 제목과 여백으로 나눈다. */
export function Section({ title, note, children }: { title: string; /** 제목 옆의 작은 설명 */ note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-11 first:mt-3">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 ">
        <h2 className="font-title text-[1.25rem]">{title}</h2>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** 결과 해설 */
export function Record({ title = "조사 기록", body }: { title?: string; body: readonly string[] }) {
  return (
    <Section title={title}>
      <div className="flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
        {body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </Section>
  );
}
