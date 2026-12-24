import { getItem } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";

/** 옅은 칸(soft)을 흰색으로 바꾼다. 색 바탕 위에서는 흰 칸이 버튼으로 보인다. */
const ON_COLOR = { "--soft": "var(--paper)" } as React.CSSProperties;

/** 문항 화면은 그 편의 옅은 색으로 통째로 칠한다. 흰 칸이 곧 누르는 보기다. */
export default async function PlayLayout({ children, params }: LayoutProps<"/t/[slug]/play">) {
  const item = getItem((await params).slug);
  return (
    <div className="min-h-dvh" style={{ ...ON_COLOR, backgroundColor: item && TOPICS[item.topic].tint }}>
      {children}
    </div>
  );
}
