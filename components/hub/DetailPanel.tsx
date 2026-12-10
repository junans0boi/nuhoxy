import Link from "next/link";
import { EmojiTile } from "@/components/EmojiTile";
import { PRIMARY_BUTTON } from "@/components/ui";
import type { HubDetail, HubDetailList } from "@/lib/tests/hub";

const SUB_HEADING = "mt-1 text-sm leading-[1.4] font-bold text-text-muted";

function DetailList({ list }: { list: HubDetailList }) {
  switch (list.kind) {
    case "steps":
      return (
        <ol className="-mt-1.5 flex flex-col gap-2">
          {list.items.map((step, index) => (
            <li key={step} className="flex items-baseline gap-2.5 text-[15px] leading-[1.45] font-semibold">
              <span
                aria-hidden="true"
                className="grid size-[22px] flex-none -translate-y-px place-items-center rounded-full bg-surface text-[13px] leading-none font-bold tabular-nums"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      );
    case "tiers":
      return (
        <ul className="-mt-1.5 flex flex-col gap-1.5">
          {list.items.map(({ range, text }) => (
            <li key={range} className="flex gap-2.5 text-sm leading-normal">
              <b className="w-[4.8em] flex-none font-bold">{range}</b>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      );
    case "types":
      return (
        <ul className="-mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
          {list.items.map(({ emoji, title }) => (
            <li key={title} className="flex items-center gap-2 text-sm leading-[1.4] font-semibold">
              <span aria-hidden="true" className="text-lg leading-none">
                {emoji}
              </span>
              {title}
            </li>
          ))}
          {list.more > 0 && <li className="col-span-full text-sm font-semibold text-text-muted">외 {list.more}가지</li>}
        </ul>
      );
  }
}

/**
 * PC 홈의 상세 패널 내용(목업 `.d-body`). 고른 테스트가 바뀌면 감싼 쪽이 key를 바꿔 페이드한다.
 * 트리(`/tree`)는 next/link가 아니라 <a>로 간다(D14): external.
 */
export function DetailPanel({
  emoji,
  color,
  category,
  title,
  subtitle,
  detail,
  start,
  external = false,
}: {
  emoji: string;
  color: string;
  category: string;
  title: string;
  subtitle: string;
  detail: Omit<HubDetail, "start">;
  start: { href: string; label: string };
  external?: boolean;
}) {
  return (
    <div className="flex animate-fade-fast flex-col gap-3.5">
      <div className="flex items-center gap-3.5">
        <EmojiTile emoji={emoji} color={color} size={60} />
        <span className="text-sm font-semibold text-text-muted">{category}</span>
      </div>
      <h2 className="text-xl leading-[1.4] font-extrabold tracking-[-0.01em]">{title}</h2>
      {subtitle && <p className="-mt-2.5 text-[15px] leading-normal text-text-muted">{subtitle}</p>}
      <p className="text-[15px] leading-[1.7]">{detail.intro}</p>
      <dl className="grid grid-cols-3 rounded-xl bg-surface">
        {detail.facts.map(([name, value]) => (
          <div key={name} className="min-w-0 px-3 py-2.5">
            <dt className="text-[13px] leading-[1.4] text-text-muted">{name}</dt>
            <dd className="text-[15px] leading-[1.4] font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      {detail.sample && (
        <>
          <h3 className={SUB_HEADING}>이런 문제가 나와요</h3>
          <div className="-mt-1.5 rounded-xl bg-surface px-3.5 py-3">
            <p className="text-[15px] leading-[1.45] font-bold">{detail.sample.text}</p>
            <ul className="mt-2 flex gap-1.5">
              {detail.sample.options.map((option) => (
                <li
                  key={option}
                  className="flex-1 rounded-lg border border-border bg-bg px-2 py-1.5 text-center text-sm leading-[1.35] font-semibold"
                >
                  {option}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      <h3 className={SUB_HEADING}>{detail.list.title}</h3>
      <DetailList list={detail.list} />
      {external ? (
            <a href={start.href} className={`${PRIMARY_BUTTON} mt-1`}>
          {start.label}
        </a>
      ) : (
        <Link href={start.href} className={`${PRIMARY_BUTTON} mt-1`}>
          {start.label}
        </Link>
      )}
      <p className="-mt-1 text-[13px] leading-[1.55] text-text-muted">{detail.note}</p>
    </div>
  );
}
