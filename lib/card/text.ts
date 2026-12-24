/** 그림에 들어갈 글의 줄 나눔. 저장 이미지와 OG 이미지가 함께 쓴다. */

/** 앞말에 붙여 읽는 짧은 말. 줄이 "척 장인", "봐 한 장도"로 시작하지 않게 한다. */
const LEANS_BACK = /^(척|쪽|속|밖|중|봐|때|수|것|거|지|줄|채|뿐|놓고|싶은|\d)(?=[\s.,?!]|$)/;
/** 뒷말에 붙여 읽는 말. 줄이 "눈치 안"으로 끝나지 않게 한다. */
const LEANS_ON = /(^| )(안|못)$/;
export const leans = (lines: readonly string[]): boolean => lines.slice(1).some((line) => LEANS_BACK.test(line)) || lines.slice(0, -1).some((line) => LEANS_ON.test(line));

/** 띄어쓰기에서 줄을 바꾸고, 한 낱말이 너비를 넘을 때만 글자 단위로 자른다. */
export function wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && measure(line + char) > maxWidth) {
        lines.push(line);
        line = char;
      } else {
        line += char;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** mark 다음에서 두 줄로 나눈다. 가장 고르게 나뉜 것도 짧은 줄이 긴 줄의 least배가 안 되면 undefined */
function splitAfter(mark: RegExp, least: number, text: string, maxWidth: number, measure: (text: string) => number): string[] | undefined {
  const evenness = (pair: string[]) => {
    const [short, long] = pair.map(measure).sort((a, b) => a - b);
    return long <= maxWidth ? short / long : 0;
  };
  return [...text.matchAll(mark)]
    .map(({ index }) => [text.slice(0, index), text.slice(index + 1)])
    .filter((pair) => evenness(pair) >= least)
    .sort((a, b) => evenness(b) - evenness(a))[0];
}

/**
 * 줄 수는 그대로 두고 줄 길이를 고르게 한다. 마지막 줄에 한 낱말만 남지 않는다.
 * 두 줄이면 문장이 끝나는 곳, 그다음 쉼표에서 먼저 나눠 본다. 붙여 읽는 말 사이는 되도록 끊지 않는다.
 */
export function balanceText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  let best = wrapText(text, maxWidth, measure);
  const count = best.length;
  if (count === 2) {
    const pair = splitAfter(/(?<=[.?!]) /g, 0.3, text, maxWidth, measure) ?? splitAfter(/(?<=,) /g, 0.5, text, maxWidth, measure);
    if (pair) return pair;
  }
  for (let width = maxWidth * 0.95; width > maxWidth / 2; width -= maxWidth * 0.05) {
    const next = wrapText(text, width, measure);
    if (next.length > count) break;
    if (!leans(next) || leans(best)) best = next;
  }
  return best;
}

export interface FitText {
  size: number;
  lines: string[];
}

/** 이름을 놓을 자리 */
export interface NameRoom {
  width: number;
  height: number;
  /** 가장 큰 글자 */
  max: number;
  /** 줄 높이(em) */
  leading: number;
  /** 첫 줄만 더 좁을 때. 옆에 도장이 걸친다. */
  firstWidth?: number;
}

/**
 * 결과 이름을 한 줄과 두 줄 가운데 글자가 가장 커지는 쪽으로 놓는다. 같으면 한 줄, 그다음 고르게 나뉜 두 줄. 낱말은 자르지 않는다.
 * @param em 글자 크기를 1로 보고 잰 너비
 */
export function fitName(title: string, { width, height, max, leading, firstWidth = width }: NameRoom, em: (text: string) => number): FitText {
  const words = title.split(" ");
  const options = words
    .map((_, i) => [words.slice(0, i).join(" "), words.slice(i).join(" ")].filter(Boolean))
    .filter((lines) => !leans(lines))
    .map((lines) => {
      const widths = lines.map(em);
      const byWidth = Math.min(...widths.map((each, i) => (i === 0 ? firstWidth : width) / each));
      return { lines, longest: Math.max(...widths), size: Math.max(0, Math.floor(Math.min(max, byWidth, height / (lines.length * leading)))) };
    })
    .sort((a, b) => b.size - a.size || a.lines.length - b.lines.length || a.longest - b.longest);
  return { lines: options[0].lines, size: options[0].size };
}
