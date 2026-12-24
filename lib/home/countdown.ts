/** 남은 시간 글. 브라우저로 내려가므로 공개 순서(content/schedule.ts)를 불러오는 파일을 여기서 쓰지 않는다. */

const two = (n: number) => String(n).padStart(2, "0");

/** "6일 01시간 12분 40초". 하루가 안 남으면 날을 뺀다. 때가 지났으면 null */
export function countdown(ms: number): string | null {
  const left = Math.ceil(ms / 1000);
  if (left <= 0) return null;
  const day = Math.floor(left / 86_400);
  const rest = `${two(Math.floor(left / 3600) % 24)}시간 ${two(Math.floor(left / 60) % 60)}분 ${two(left % 60)}초`;
  return day > 0 ? `${day}일 ${rest}` : rest;
}
