/** 남은 시간 글. 브라우저로 내려가므로 공개 순서(content/schedule.ts)를 불러오는 파일을 여기서 쓰지 않는다. */

const two = (n: number) => String(n).padStart(2, "0");

export interface CountdownPart {
  value: string;
  unit: "일" | "시간" | "분" | "초";
}

/** 6일 01시간 12분 40초를 칸으로 나눈 것. 하루가 안 남으면 날을 뺀다. 때가 지났으면 null */
export function countdownParts(ms: number): CountdownPart[] | null {
  const left = Math.ceil(ms / 1000);
  if (left <= 0) return null;
  const day = Math.floor(left / 86_400);
  return [
    ...(day > 0 ? [{ value: String(day), unit: "일" } as const] : []),
    { value: two(Math.floor(left / 3600) % 24), unit: "시간" },
    { value: two(Math.floor(left / 60) % 60), unit: "분" },
    { value: two(left % 60), unit: "초" },
  ];
}
