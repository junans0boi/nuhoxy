import { buttonClass, COLUMN } from "@/components/ui";

/** 문항 화면의 스크립트가 늦거나 막혔을 때만 몇 초 뒤에 보인다. 서버가 그린 첫 화면에만 넣는다. */
export const LateNotice = ({ className }: { className: string }) => (
  <div className={`${COLUMN} ${className} animate-late! text-center`}>
    <p className="text-lg leading-[1.45] font-bold text-balance">문항을 아직 못 불러왔어요. 연결을 확인하고 다시 열어 주세요.</p>
    {/* 빈 주소는 지금 주소를 쿼리까지 그대로 새로 연다. 스크립트 없이도 눌리고 친구 문제의 코드도 남는다. */}
    <a href="" className={`${buttonClass("ink")} mt-5`}>
      다시 불러오기
    </a>
  </div>
);
