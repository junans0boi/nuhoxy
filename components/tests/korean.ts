/**
 * 낱말 뒤에 붙는 주격 조사 "이/가". 마지막 글자가 받침 있는 한글이면 "이", 받침 없는 한글이면 "가".
 * 한글이 아닌 글자로 끝나면(숫자·영문·이모지) "이(가)"로 둔다.
 */
export function subjectParticle(word: string): "이" | "가" | "이(가)" {
  const last = word.trim().at(-1);
  if (!last) return "이(가)";
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "이(가)";
  return code % 28 === 0 ? "가" : "이";
}
