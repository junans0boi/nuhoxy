/**
 * 도형 얼굴: 모양 × 색 × 눈 × 입 × 소품 → SVG 문자열.
 * 화면(components/Face.tsx), 저장 이미지(lib/card), OG 이미지(lib/og)가 모두 이 함수를 쓴다.
 *
 * 그림은 200×200 안에 다 들어온다(tests/face.test.ts가 모든 조합을 그려 확인한다).
 * 눈과 입의 자리는 모양이 달라도 같고, 소품은 모양마다 붙는 자리(ANCHORS)가 다르다.
 */
import type { Face, FaceExtra, FaceEyes, FaceMouth, FaceShape } from "../content/types.ts";
import { BASE, faceColor } from "../design/colors.ts";

const K = BASE.ink;
const LINE = `fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;

const SHAPES: Record<FaceShape, string> = {
  egg: "M100 24c40 0 66 44 66 87 0 40-28 67-66 67s-66-27-66-67c0-43 26-87 66-87z",
  bread: "M46 178c-8 0-12-5-12-12v-60C18 96 18 38 66 38h68c48 0 48 58 32 68v60c0 7-4 12-12 12z",
  blob: "M58 44c30-24 84-18 104 12 18 28 18 70-2 96-22 28-86 34-114 8C18 134 22 74 58 44z",
  drop: "M100 20c12 26 66 58 66 100 0 36-28 58-66 58s-66-22-66-58c0-42 54-74 66-100z",
  cloud: "M54 174c-44 0-48-56-12-66C34 58 88 34 112 62c34-16 66 14 54 46 32 12 24 66-12 66z",
  block: "M46 38h108c10 0 16 6 16 16v108c0 10-6 16-16 16H46c-10 0-16-6-16-16V54c0-10 6-16 16-16z",
  ghost: "M100 26c42 0 64 30 64 70v84l-21-15-21 15-22-15-22 15-21-15-21 15V96c0-40 22-70 64-70z",
  star: "M100 20l25 42 57 6-36 42 10 66-56-24-56 24 10-66-36-42 57-6z",
};

/**
 * 소품이 붙는 자리.
 * top: 왕관과 새싹이 앉는 머리 꼭대기 y (x는 늘 100)
 * band: 머리띠 양 끝 x와 높이 y
 * cheek: 볼 터치 중심이 가운데(100)에서 떨어진 거리
 * brow: 눈썹을 아래로 내리는 정도. 이마가 좁은 모양에서 테두리와 겹치지 않게 한다.
 */
interface Anchor {
  top: number;
  band: [left: number, right: number, y: number];
  cheek: number;
  brow: number;
}
const ANCHORS: Record<FaceShape, Anchor> = {
  egg: { top: 24, band: [46, 154, 68], cheek: 46, brow: 0 },
  bread: { top: 38, band: [33, 167, 66], cheek: 46, brow: 0 },
  blob: { top: 29, band: [37, 165, 68], cheek: 46, brow: 0 },
  drop: { top: 22, band: [58, 142, 73], cheek: 46, brow: 7 },
  cloud: { top: 55, band: [46, 164, 76], cheek: 46, brow: 8 },
  block: { top: 38, band: [32, 168, 68], cheek: 46, brow: 0 },
  ghost: { top: 26, band: [43, 157, 68], cheek: 46, brow: 0 },
  star: { top: 22, band: [68, 132, 64], cheek: 40, brow: 9 },
};

const both = (draw: (x: number) => string) => draw(74) + draw(126);
const dot = (x: number, y: number, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/>`;
const white = (x: number) => `<circle cx="${x}" cy="96" r="17" fill="#fff"/>`;
const line = (d: string) => `<path d="${d}" ${LINE}/>`;

const EYES: Record<FaceEyes, string> = {
  dot: both((x) => dot(x, 98)),
  wide: both((x) => white(x) + dot(x, 98)),
  side: both((x) => white(x) + dot(x + 8, 97)),
  sleepy: both((x) => `<path d="M${x - 15} 94h30a15 15 0 0 1-30 0z" fill="#fff"/>${dot(x, 101, 5)}${line(`M${x - 17} 94h34`)}`),
  happy: both((x) => line(`M${x - 13} 102q13-18 26 0`)),
  shut: both((x) => line(`M${x - 13} 95q13 12 26 0`)),
  cross: both((x) => line(`M${x - 10} 87l20 20m0-20l-20 20`)),
  glare: line("M56 82l34 12M144 82l-34 12") + dot(76, 103) + dot(124, 103),
};

const MOUTHS: Record<FaceMouth, string> = {
  flat: line("M84 132h32"),
  smile: line("M80 126q20 22 40 0"),
  smirk: line("M82 132q20 6 36-10"),
  oh: `<ellipse cx="100" cy="134" rx="10" ry="13" fill="${K}"/>`,
  wavy: line("M76 132q8-10 16 0t16 0 16 0"),
  frown: line("M82 138q18-18 36 0"),
  laugh: `<path d="M74 122h52c0 40-52 40-52 0z" fill="${K}"/><path d="M86 145c8-8 20-8 28 0-8 8-20 8-28 0z" fill="#FF6B6B"/>`,
  teeth: `<rect x="74" y="122" width="52" height="22" rx="8" fill="#fff" stroke="${K}" stroke-width="6"/><path d="M91 122v22M109 122v22" stroke="${K}" stroke-width="4"/>`,
};

const EXTRAS: Record<FaceExtra, (at: Anchor) => string> = {
  blush: ({ cheek }) =>
    [100 - cheek, 100 + cheek]
      .map((x) => `<ellipse cx="${x}" cy="120" rx="10" ry="6.5" fill="#FF5D73" fill-opacity=".5"/>`)
      .join(""),
  sweat: () => `<path d="M162 40c4 9 13 17 13 27a13 13 0 0 1-26 0c0-10 9-18 13-27z" fill="#7CD0FF" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>`,
  // 몸 테두리와 겹쳐도 읽히게 흰 테를 두른다.
  zzz: () => {
    const d = "M148 36h20l-20 22h20M176 11h12l-12 14h12";
    return `<path d="${d}" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>${line(d)}`;
  },
  phone: () =>
    `<g transform="rotate(12 158 152)"><rect x="140" y="122" width="36" height="60" rx="8" fill="${K}"/><rect x="146" y="130" width="24" height="42" rx="2" fill="#fff"/></g>`,
  coffee: () =>
    `<path d="M154 134l-6-24" ${LINE}/><path d="M136 136h44l-6 50h-32z" fill="#fff" stroke="${K}" stroke-width="6" stroke-linejoin="round"/><path d="M131 136h54" stroke="${K}" stroke-width="9" stroke-linecap="round"/>`,
  crown: ({ top }) =>
    `<path transform="translate(100 ${Math.max(top + 12, 40)})" d="M-33 0l-6-31 21 14 18-19 18 19 21-14-6 31z" fill="#FFD028" stroke="${K}" stroke-width="6" stroke-linejoin="round"/>`,
  tear: () => `<path d="M66 116v36M134 116v36" stroke="#7CD0FF" stroke-width="12" stroke-linecap="round"/>`,
  brow: ({ brow }) => line(`M58 ${72 + brow}q14-10 28-2M114 ${64 + brow}q14-10 28 2`),
  band: ({ band: [left, right, y] }) => {
    const d = `M${left} ${y}q${(right - left) / 2}-16 ${right - left} 0`;
    return `<path d="${d}" fill="none" stroke="#fff" stroke-width="16"/><path d="${d}" fill="none" stroke="#FF4D4D" stroke-width="7"/>`;
  },
  glasses: () => `<g fill="none" stroke="${K}" stroke-width="6"><circle cx="72" cy="98" r="22"/><circle cx="128" cy="98" r="22"/><path d="M94 96h12"/></g>`,
  sprout: ({ top }) =>
    `<g transform="translate(100 ${Math.max(top, 30)})"><path d="M0 4v-18" ${LINE}/><path d="M0-12c-6-14-24-14-28-6 6 10 18 14 28 6zM0-12c6-14 24-14 28-6-6 10-18 14-28 6z" fill="#3ECF6B" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></g>`,
};

/** 몸보다 먼저 그려 뒤로 들어가는 소품 */
const BEHIND: readonly FaceExtra[] = ["sprout"];

/** `<svg viewBox="0 0 200 200">` 문자열. 크기는 쓰는 쪽에서 정한다. */
export function faceSvg({ shape, color, eyes, mouth, extras = [] }: Face): string {
  const at = ANCHORS[shape];
  const draw = (behind: boolean) =>
    extras
      .filter((extra) => BEHIND.includes(extra) === behind)
      .map((extra) => EXTRAS[extra](at))
      .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${draw(true)}<path d="${SHAPES[shape]}" fill="${faceColor(color)}" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>${EYES[eyes]}${MOUTHS[mouth]}${draw(false)}</svg>`;
}

/**
 * `<img>`와 캔버스에 넣는 data 주소. 일부 브라우저는 크기가 없는 SVG를 캔버스에 못 그리므로 size를 적는다.
 * @param size 한 변(px)
 */
export function faceDataUrl(face: Face, size: number): string {
  const svg = faceSvg(face).replace("<svg ", `<svg width="${size}" height="${size}" `);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 조합에 쓸 수 있는 값 전부. 콘텐츠 검사와 테스트가 쓴다. */
export const FACE_PARTS = {
  shape: Object.keys(SHAPES) as FaceShape[],
  eyes: Object.keys(EYES) as FaceEyes[],
  mouth: Object.keys(MOUTHS) as FaceMouth[],
  extras: Object.keys(EXTRAS) as FaceExtra[],
};

/** 사이트의 얼굴. 곁눈질하는 하늘색 유령으로 탭 아이콘과 같은 그림이다. */
export const GHOST: Face = { shape: "ghost", color: "sky", eyes: "side", mouth: "smirk" };

/** 흰자가 있는 눈. 눈동자만 움직여서는 작은 얼굴에서 바뀐 것이 잘 안 보인다. */
const OPEN_EYES: readonly FaceEyes[] = ["wide", "side"];

/**
 * 보기를 고른 순간의 얼굴. 같은 얼굴에서 눈만 바꿔 "내 답을 봤다"는 반응을 보인다. 새 그림은 없다.
 * 눈을 크게 뜨고, 원래 흰자가 보이는 눈이면 웃는 눈(^^)이 된다.
 */
export const startledFace = (face: Face): Face => ({ ...face, eyes: OPEN_EYES.includes(face.eyes) ? "happy" : "wide" });

/** 마지막 답 뒤 "다 봤다…"의 얼굴. 같은 얼굴이 곁눈질한다. */
export const peekingFace = (face: Face): Face => ({ ...face, eyes: "side" });
