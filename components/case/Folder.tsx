import { TOPICS, type TopicKey } from "@/lib/content/topics";

/**
 * 폴더 한 장: 주제의 옅은 색 폴더에 색인이 튀어나오고, 그 안에 흰 종이가 놓인다. 홈의 새 사건, 소개, 판정서가 쓴다.
 * @param tab 색인에 적는 짧은 글. 예: "사건 No.006 · 단톡·폰"
 */
export function Folder({ topic, tab, className = "", children }: { topic: TopicKey; tab: React.ReactNode; className?: string; children: React.ReactNode }) {
  const { tint, ink } = TOPICS[topic];
  return (
    <div className={`flex flex-col ${className}`}>
      <p className="max-w-[85%] self-start rounded-t-[14px] px-4 pt-1.5 pb-0.5 text-[0.8125rem] leading-[1.5] font-extrabold" style={{ backgroundColor: tint, color: ink }}>
        {tab}
      </p>
      <div className="flex flex-1 flex-col rounded-[20px] rounded-tl-none p-3" style={{ backgroundColor: tint }}>
        <div className="flex-1 rounded-[14px] bg-paper p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
