/**
 * 생년월일 → 운세 번호. 같은 생일이면 언제 어느 기기에서 봐도 같다.
 * 공개한 뒤에는 이 계산과 콘텐츠의 줄 수, 줄 순서를 바꾸지 않는다. 바꾸면 이미 본 사람의 운세가 달라진다.
 */

/** 고를 수 있는 가짓수 */
export interface FortuneCounts {
  total: number;
  money: number;
  work: number;
  love: number;
}

/** 각 목록에서 몇 번째(0부터) 글인지 */
export type FortuneDraw = FortuneCounts;

/** FNV-1a 뒤에 비트를 한 번 더 섞어, 하루 차이인 생일도 멀리 떨어진 번호가 되게 한다. 암호용이 아니다. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return (value ^ (value >>> 16)) >>> 0;
}

/**
 * @param year 운세의 해. 해가 바뀌면 같은 생일도 다른 운세가 나온다.
 * @param digits 생년월일 8자리
 */
export function drawFortune(year: number, digits: string, counts: FortuneCounts): FortuneDraw {
  const pick = (part: keyof FortuneCounts) => hash(`${year}:${digits}:${part}`) % counts[part];
  return { total: pick("total"), money: pick("money"), work: pick("work"), love: pick("love") };
}
