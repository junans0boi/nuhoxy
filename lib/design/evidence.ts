/**
 * 편마다 하나씩 있는 증거물 그림. 혐의에 나오는 물건을 그대로 그린다("넵."의 마침표, 사흘째 담긴 장바구니).
 * 화면(components/case/Evidence.tsx), 저장 이미지(lib/card), 링크 미리보기(lib/og)가 같은 그림을 쓰도록 SVG 글로 적는다.
 *
 * 그리는 법: 160 x 120 칸에 같은 굵기의 잉크 선, 흰 면, 형광(HI)과 빨강(RED)만 쓴다. 사람이나 캐릭터는 그리지 않는다.
 * 그림 속 글자를 바꾸거나 더하면 `npm run evidence:glyphs`를 돌린다(이미지에는 글꼴 대신 외곽선이 들어간다).
 */
import { BASE } from "./colors.ts";

const { ink: INK, paper: PAPER, hi: HI, spicy: RED } = BASE;

/** 그림 속 글자 하나를 SVG로 바꾼다. x는 가운데, y는 글자의 밑선 */
export type DrawText = (x: number, y: number, size: number, text: string, fill?: string) => string;

/** 화면에서는 글꼴로 적는다. */
const asText: DrawText = (x, y, size, text, fill = INK) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" letter-spacing="-0.04em" text-anchor="middle" fill="${fill}" stroke="none">${text}</text>`;

/** 말풍선. 꼬리는 왼쪽 아래(left)나 오른쪽 아래에 달린다. */
const bubble = (x: number, y: number, w: number, h: number, left = true): string => {
  const r = 14;
  const tail = left
    ? `H${x + 34}L${x + 16} ${y + h + 13}V${y + h}H${x + r}`
    : `H${x + w - r}H${x + w - 16}V${y + h + 13}L${x + w - 34} ${y + h}H${x + r}`;
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}${tail}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
};

const check = (x: number, y: number): string => `<path d="M${x} ${y}l5 6 10-12" fill="none" />`;

/** 편의 slug와 알림판의 id마다 하나. */
const drawings = (t: DrawText): Record<string, string> => ({
  "fortune-2027": `
    <g transform="rotate(-5 80 60)">
      <rect x="36" y="22" width="88" height="84" rx="10" />
      <path d="M36 46V32a10 10 0 0 1 10-10h68a10 10 0 0 1 10 10v14z" fill="${HI}" />
      <path d="M58 14v16M102 14v16" />
      ${t(80, 76, 29, "2027")}
      ${t(80, 97, 15, "대박? 쪽박?")}
    </g>
  `,
  "meme-2026": `
    <g transform="rotate(5 80 60)">
      <rect x="38" y="10" width="84" height="102" rx="7" />
      ${t(70, 34, 16, "밈 영역")}
      <path d="M50 44h60" stroke-width="3" />
      ${[60, 78, 96].map((y, i) => `<circle cx="58" cy="${y}" r="6" fill="${i === 1 ? INK : PAPER}" stroke-width="3"/><path d="M72 ${y}h${[34, 26, 30][i]}" stroke-width="3"/>`).join("")}
      <ellipse cx="60" cy="79" rx="21" ry="16" fill="none" stroke="${RED}" transform="rotate(-14 60 79)" />
    </g>
  `,
  "read-ignore": `
      <path d="${bubble(16, 12, 92, 40)}" />
      ${t(62, 39, 18, "뭐 해??")}
      ${t(124, 50, 14, "읽음")}
      <path d="${bubble(66, 66, 80, 36, false)}" fill="${HI}" stroke-dasharray="7 7" />
      ${[92, 106, 120].map((x) => `<circle cx="${x}" cy="84" r="3.5" fill="${INK}" stroke="none"/>`).join("")}
  `,
  "pick-me": `
      <g transform="rotate(-9 54 62)">
        <rect x="26" y="22" width="56" height="78" rx="9" />
        ${t(54, 72, 34, "A")}
      </g>
      <g transform="rotate(8 106 62)">
        <rect x="78" y="22" width="56" height="78" rx="9" fill="${HI}" />
        ${t(106, 72, 34, "B")}
      </g>
      <circle cx="132" cy="24" r="15" />
      ${check(124, 24)}
  `,
  groupchat: `
      <path d="${bubble(18, 34, 74, 32)}" />
      <path d="M32 50h40" />
      <path d="${bubble(50, 66, 82, 32, false)}" />
      <path d="M66 82h48" />
      <rect x="82" y="10" width="62" height="32" rx="16" fill="${RED}" />
      ${t(112, 33, 19, "300+", PAPER)}
  `,
  noonchi: `
      <path d="${bubble(18, 18, 104, 62)}" />
      ${t(62, 62, 38, "넵")}
      <path d="M121 87l19 20" stroke-width="9" />
      <circle cx="102" cy="67" r="27" fill="${HI}" />
      <circle cx="102" cy="67" r="8" fill="${INK}" stroke="none" />
  `,
  homebody: `
    <g transform="rotate(4 80 60)">
      <path d="M22 28h30" stroke-width="9" />
      <path d="M56 8h48a8 8 0 0 1 8 8v88a8 8 0 0 1-8 8H56a8 8 0 0 1-8-8V46l14-6a14 14 0 1 0-14-14V16a8 8 0 0 1 8-8z" />
      <rect x="57" y="55" width="46" height="46" rx="6" fill="${HI}" stroke-width="3" />
      ${t(80, 75, 16, "안")}
      ${t(80, 93, 16, "나가요")}
    </g>
  `,
  "kid-2000s": `
    <g transform="rotate(-7 80 60)">
      <path d="M103 14V4" stroke-width="6" />
      <rect x="50" y="8" width="60" height="50" rx="9" />
      <rect x="59" y="17" width="42" height="31" rx="3" fill="${HI}" stroke-width="3" />
      ${t(80, 38, 14, "놀토!")}
      <rect x="50" y="60" width="60" height="54" rx="9" />
      <path d="${[74, 87, 100].flatMap((y) => [64, 80, 96].map((x) => `M${x - 3} ${y}h6`)).join("")}" stroke-width="6" />
    </g>
  `,
  godlife: `
      <path d="M52 98l-9 12M108 98l9 12" />
      <path d="M36 38a18 18 0 0 1 27-21zM124 38a18 18 0 0 0-27-21z" fill="${HI}" />
      <circle cx="80" cy="64" r="42" />
      ${t(80, 62, 25, "5:00")}
      ${t(80, 82, 14, "다시 알림")}
      ${t(138, 30, 15, "z")}
      ${t(148, 16, 20, "Z")}
  `,
  "order-for-me": `
    <g transform="rotate(-4 80 60)">
      <rect x="34" y="10" width="92" height="102" rx="8" />
      ${t(80, 33, 16, "차림표")}
      <path d="M46 42h68" stroke-width="3" />
      ${t(70, 62, 15, "돈가스")}
      ${t(70, 82, 15, "칼국수")}
      <rect x="42" y="88" width="76" height="19" rx="4" fill="${HI}" stroke="none" />
      ${t(70, 103, 15, "아무거나")}
      ${check(101, 98)}
    </g>
  `,
  "bought-or-not": `
      <path d="M12 18h16l16 58h72l14-44H33" fill="none" />
      <path d="M33 32h97l-14 44H44z" />
      <path d="M62 32l6 44M94 32l-4 44M38 53h85" stroke-width="3" />
      <circle cx="56" cy="98" r="9" />
      <circle cx="104" cy="98" r="9" />
      <rect x="88" y="8" width="60" height="30" rx="8" fill="${HI}" />
      ${t(118, 29, 16, "3일째")}
  `,
  procrastinate: `
    <g transform="rotate(4 80 60)">
      <path d="M34 12h92v72l-24 26H34z" fill="${HI}" />
      <path d="M126 84h-24v26z" />
      ${t(68, 35, 16, "오늘 할 일")}
      ${[52, 72, 92].map((y, i) => `<g stroke-width="3"><rect x="44" y="${y - 7}" width="13" height="13" rx="3"/><path d="M66 ${y}h${[46, 34, 22][i]}"/></g>`).join("")}
    </g>
  `,
  "first-day": `
      <path d="M58 -6l18 26M102 -6l-18 26" stroke-width="8" />
      <rect x="40" y="26" width="80" height="90" rx="10" />
      <path d="M40 52V36a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v16z" fill="${HI}" />
      <rect x="70" y="14" width="20" height="18" rx="5" />
      ${t(80, 48, 13, "안녕하세요")}
      ${t(80, 83, 22, "얌전함")}
      <path d="M50 78l60-7" stroke="${RED}" stroke-width="6" />
      <path d="M56 101h48" stroke-width="3" />
  `,
  "exam-week": `
      <rect x="18" y="82" width="82" height="24" rx="5" />
      <path d="M32 82v24" />
      <rect x="26" y="58" width="74" height="24" rx="5" fill="${HI}" />
      <path d="M40 58v24" />
      ${t(72, 76, 13, "시험 범위")}
      <path d="M116 70L100 8" stroke-width="6" />
      <path d="M105 68l24-7 17 45-32 8z" />
      <path d="M120 82l5 27M130 78l8 28" stroke-width="3" />
  `,
  dopamine: `
    <g transform="rotate(-6 80 60)">
      <rect x="50" y="6" width="62" height="108" rx="12" />
      <rect x="58" y="16" width="46" height="88" rx="5" fill="${INK}" stroke="none" />
      <path d="M73 48v24l20-12z" fill="${HI}" stroke="none" />
      <path d="M65 93h32" stroke="${PAPER}" stroke-width="3" />
      <path d="M65 93h22" stroke="${RED}" stroke-width="4" />
      <rect x="92" y="4" width="58" height="30" rx="15" fill="${RED}" />
      ${t(121, 25, 16, "12개째", PAPER)}
    </g>
  `,
  "crime-record": `
      <path d="M92 58l46 40" stroke-width="11" />
      <g transform="rotate(41 74 44)">
        <rect x="42" y="26" width="64" height="36" rx="5" />
        <rect x="34" y="20" width="14" height="48" rx="5" fill="${HI}" />
        <rect x="100" y="20" width="14" height="48" rx="5" fill="${HI}" />
      </g>
      <rect x="20" y="96" width="74" height="15" rx="5" />
  `,
  "phone-age": `
    <g transform="rotate(5 80 60)">
      <rect x="46" y="6" width="68" height="108" rx="12" />
      <rect x="55" y="18" width="50" height="66" rx="5" fill="${HI}" stroke-width="3" />
      ${t(80, 70, 52, "가")}
      <path d="M58 98h44" stroke-width="3" />
      <circle cx="96" cy="98" r="7" fill="${INK}" />
    </g>
  `,
  "crush-tell": `
      <path d="${bubble(28, 14, 104, 74)}" />
      <path d="M80 76C54 58 56 36 70 36c6 0 9 4 10 8 1-4 4-8 10-8 14 0 16 22-10 40z" fill="${RED}" />
  `,
  "ex-files": `
      <g transform="rotate(-8 56 60)">
        <path d="M22 14h52l-8 20 10 18-10 20 8 34H22z" />
        <path d="M31 24h36l-4 10 8 18-6 14 2 14H31z" fill="${HI}" stroke-width="3" />
      </g>
      <g transform="rotate(9 108 60)">
        <path d="M92 14h44v92H92l-8-34 10-20-10-18z" />
        <path d="M95 24h32v56H93l-2-10 10-18-10-18z" fill="${HI}" stroke-width="3" />
      </g>
  `,
  spicy: `
      <path d="M116 34c6 40-26 74-88 72 34-10 44-30 48-58 3-18 34-26 40-14z" fill="${RED}" />
      <path d="M98 28c-8-2-14 4-20 12 10-2 14 4 20 2 6 4 12 0 22 4-2-10-10-18-22-18z" fill="${HI}" />
      <path d="M100 28c0-10 6-17 16-18" fill="none" stroke-width="6" />
      <path d="M88 58c-3 14-10 24-20 31" fill="none" stroke="${PAPER}" />
  `,
  versus: `
      <g transform="rotate(-8 46 60)">
        <rect x="16" y="22" width="56" height="76" rx="9" fill="${HI}" />
        ${t(44, 67, 20, "나")}
      </g>
      <g transform="rotate(8 114 60)">
        <rect x="88" y="22" width="56" height="76" rx="9" />
        ${t(116, 67, 20, "너")}
      </g>
      <circle cx="80" cy="60" r="20" fill="${INK}" />
      ${t(80, 67, 19, "VS", PAPER)}
  `,
  suggest: `
      <path d="M30 18h84v90H30z" />
      ${t(72, 44, 16, "이런 거")}
      <path d="M44 60h50M44 76h36M44 92h22" stroke-width="3" />
      <g transform="rotate(38 116 66)">
        <path d="M106 18h20v66l-10 18-10-18z" fill="${HI}" />
        <path d="M106 30h20M106 84h20" />
      </g>
  `,
});

/** 그림을 아직 그리지 않은 편. 닫힌 파일이 대신 놓인다. */
const fallback = (t: DrawText): string => `
    <path d="M26 34a8 8 0 0 1 8-8h28l10 12h54a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" />
    ${t(80, 86, 36, "?")}
`;

export const EVIDENCE_BOX = { width: 160, height: 120 } as const;
/** 그림이 있는 이름 */
export const EVIDENCE_KEYS: readonly string[] = Object.keys(drawings(() => ""));

/** <svg> 안에 넣을 그림. 이름에 맞는 그림이 없으면 닫힌 파일이 대신 나온다. */
export const evidenceMarkup = (of: string, text: DrawText = asText): string =>
  `<g fill="${PAPER}" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${drawings(text)[of] ?? fallback(text)}</g>`.replace(/\n\s*/g, "");
