/** 문항의 말풍선 위에 얹는 말. 사이트 이름이 말을 건다. */
export const BUBBLE_LEAD = "너 혹시…";

/**
 * 문항을 얼굴이 하는 말풍선으로. 작은 얼굴이 왼쪽에서 "너 혹시…" 하고 묻는다.
 * 좁은 화면이나 큰 글자에서는(칸이 20rem보다 좁으면) 얼굴이 위로 올라가고 꼬리도 위를 가리킨다.
 * rem이라 글자를 키우면 일찍 위로 올라가 말풍선이 넓어진다. Tailwind가 찾을 수 있게 클래스 이름은 끝까지 적는다.
 * "너 혹시…"는 꾸밈이라 화면 읽기 프로그램은 질문(children의 제목)부터 읽는다.
 * @param face 얼굴 그림(크기는 이 틀이 정한다)
 */
export function QuestionBubble({ face, children }: { face: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="@container mt-5 mb-6">
      <div className="flex flex-col items-center gap-3.5 @min-[20rem]:flex-row @min-[20rem]:items-end @min-[20rem]:gap-2">
        <span
          aria-hidden="true"
          className="sticker block w-[clamp(56px,calc(100dvh-560px),92px)] flex-none -rotate-[9deg] @min-[20rem]:-mb-1.5 @min-[20rem]:w-[92px]"
        >
          {face}
        </span>
        <div
          className={[
            "relative w-full min-w-0 rounded-[26px] border-[3px] border-ink bg-paper px-[18px] pt-3 pb-4",
            // 꼬리: 잉크 테두리 두 변만 있는 네모를 돌려 말풍선 테두리에 반쯤 걸친다.
            "before:absolute before:size-4 before:rotate-45 before:border-ink before:bg-paper before:content-['']",
            "before:-top-[10px] before:left-[calc(50%-8px)] before:border-t-[3px] before:border-l-[3px]",
            "@min-[20rem]:flex-1 @min-[20rem]:before:top-auto @min-[20rem]:before:bottom-6 @min-[20rem]:before:-left-[10px] @min-[20rem]:before:border-t-0 @min-[20rem]:before:border-b-[3px]",
          ].join(" ")}
        >
          <p aria-hidden="true" className="text-muted text-[0.9375rem] leading-[1.6] font-extrabold">
            {BUBBLE_LEAD}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}

/** 고른 보기에 붙는 "탁" 딱지. 소리 흉내라 화면 읽기 프로그램은 건너뛴다. 보기 버튼(relative) 안에 넣는다. */
export function Tak() {
  return (
    <span
      aria-hidden="true"
      className="animate-tak bg-pink text-ink absolute -top-3.5 -right-1.5 rotate-[8deg] rounded-full border-[2.5px] border-ink px-2.5 text-sm leading-[1.5] font-extrabold sticker-box [--cut:3px]"
    >
      탁
    </span>
  );
}
