/** 글꼴이 없는 곳(저장 이미지, 링크 미리보기)에 넣는 증거물 그림. 글자까지 외곽선이라 어느 기기에서도 똑같이 보인다. */
import { EVIDENCE_BOX, type DrawText, evidenceMarkup } from "./evidence.ts";
import { GLYPHS } from "./evidence-glyphs.ts";
import { BASE } from "./colors.ts";

/** 화면의 letter-spacing과 같은 자간(글자 크기 1000 기준) */
const TRACKING = -40;

const asOutline: DrawText = (x, y, size, text, fill = BASE.ink) => {
  let at = 0;
  const paths = [...text].map((char) => {
    const [advance, path] = GLYPHS[char] ?? [0, ""];
    const placed = path && `<path transform="translate(${at} 0)" d="${path}"/>`;
    at += advance + TRACKING;
    return placed;
  });
  const scale = size / 1000;
  return `<g fill="${fill}" stroke="none" transform="translate(${x - (at * scale) / 2} ${y}) scale(${scale})">${paths.join("")}</g>`;
};

/** 그림 둘레의 여백. 기울어진 끈이나 선의 굵기가 칸 밖으로 조금 나간다. */
const PAD = 8;

/** 이미지 주소로 바로 쓰는 SVG의 크기. 넓이를 정하면 이 비율로 높이가 따라온다. */
export const EVIDENCE_IMAGE = { width: EVIDENCE_BOX.width + PAD * 2, height: EVIDENCE_BOX.height + PAD * 2 };
export function evidenceImage(of: string, width: number): string {
  const { width: w, height: h } = EVIDENCE_IMAGE;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${(width * h) / w}" viewBox="${-PAD} ${-PAD} ${w} ${h}">${evidenceMarkup(of, asOutline)}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
