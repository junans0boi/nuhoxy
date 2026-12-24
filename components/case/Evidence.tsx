import type { ReactNode } from "react";

/** 종이처럼 흰 면에 잉크 선. 모든 증거물이 같은 굵기와 색을 쓴다. */
const HI = "var(--hi)";
const INK = "var(--ink)";
const RED = "var(--spicy)";

function T({ x, y, size, children, fill = INK }: { x: number; y: number; size: number; children: string; fill?: string }) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={800} letterSpacing="-0.04em" textAnchor="middle" fill={fill} stroke="none">
      {children}
    </text>
  );
}

/** 말풍선. 꼬리는 왼쪽 아래(left)나 오른쪽 아래에 달린다. */
const bubble = (x: number, y: number, w: number, h: number, left = true) => {
  const r = 14;
  const tail = left
    ? `H${x + 34}L${x + 16} ${y + h + 13}V${y + h}H${x + r}`
    : `H${x + w - r}H${x + w - 16}V${y + h + 13}L${x + w - 34} ${y + h}H${x + r}`;
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}${tail}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
};

const Check = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}l5 6 10-12`} fill="none" />;

/** 편의 slug와 알림판의 id마다 증거물 하나. 160 x 120 칸에 그린다. */
const DRAWINGS: Record<string, ReactNode> = {
  "fortune-2027": (
    <g transform="rotate(-5 80 60)">
      <rect x="36" y="22" width="88" height="84" rx="10" />
      <path d="M36 46V32a10 10 0 0 1 10-10h68a10 10 0 0 1 10 10v14z" fill={HI} />
      <path d="M58 14v16M102 14v16" />
      <T x={80} y={76} size={29}>2027</T>
      <T x={80} y={97} size={15}>대박? 쪽박?</T>
    </g>
  ),
  "meme-2026": (
    <g transform="rotate(5 80 60)">
      <rect x="38" y="10" width="84" height="102" rx="7" />
      <T x={70} y={34} size={16}>밈 영역</T>
      <path d="M50 44h60" strokeWidth="3" />
      {[60, 78, 96].map((y, i) => (
        <g key={y}>
          <circle cx="58" cy={y} r="6" fill={i === 1 ? INK : undefined} strokeWidth="3" />
          <path d={`M72 ${y}h${[34, 26, 30][i]}`} strokeWidth="3" />
        </g>
      ))}
      <ellipse cx="60" cy="79" rx="21" ry="16" fill="none" stroke={RED} transform="rotate(-14 60 79)" />
    </g>
  ),
  "read-ignore": (
    <>
      <path d={bubble(16, 12, 92, 40)} />
      <T x={62} y={39} size={18}>뭐 해??</T>
      <T x={124} y={50} size={14}>읽음</T>
      <path d={bubble(66, 66, 80, 36, false)} fill={HI} strokeDasharray="7 7" />
      {[92, 106, 120].map((x) => (
        <circle key={x} cx={x} cy="84" r="3.5" fill={INK} stroke="none" />
      ))}
    </>
  ),
  "pick-me": (
    <>
      <g transform="rotate(-9 54 62)">
        <rect x="26" y="22" width="56" height="78" rx="9" />
        <T x={54} y={72} size={34}>A</T>
      </g>
      <g transform="rotate(8 106 62)">
        <rect x="78" y="22" width="56" height="78" rx="9" fill={HI} />
        <T x={106} y={72} size={34}>B</T>
      </g>
      <circle cx="132" cy="24" r="15" />
      <Check x={124} y={24} />
    </>
  ),
  groupchat: (
    <>
      <path d={bubble(18, 34, 74, 32)} />
      <path d="M32 50h40" />
      <path d={bubble(50, 66, 82, 32, false)} />
      <path d="M66 82h48" />
      <rect x="82" y="10" width="62" height="32" rx="16" fill={RED} />
      <T x={112} y={33} size={19} fill="var(--paper)">300+</T>
    </>
  ),
  noonchi: (
    <>
      <path d={bubble(18, 18, 104, 62)} />
      <T x={62} y={62} size={38}>넵</T>
      <path d="M121 87l19 20" strokeWidth="9" />
      <circle cx="102" cy="67" r="27" fill={HI} />
      <circle cx="102" cy="67" r="8" fill={INK} stroke="none" />
    </>
  ),
  homebody: (
    <g transform="rotate(4 80 60)">
      <path d="M22 28h30" strokeWidth="9" />
      <path d="M56 8h48a8 8 0 0 1 8 8v88a8 8 0 0 1-8 8H56a8 8 0 0 1-8-8V46l14-6a14 14 0 1 0-14-14V16a8 8 0 0 1 8-8z" />
      <rect x="57" y="55" width="46" height="46" rx="6" fill={HI} strokeWidth="3" />
      <T x={80} y={75} size={16}>안</T>
      <T x={80} y={93} size={16}>나가요</T>
    </g>
  ),
  "kid-2000s": (
    <g transform="rotate(-7 80 60)">
      <path d="M103 14V4" strokeWidth="6" />
      <rect x="50" y="8" width="60" height="50" rx="9" />
      <rect x="59" y="17" width="42" height="31" rx="3" fill={HI} strokeWidth="3" />
      <T x={80} y={38} size={14}>놀토!</T>
      <rect x="50" y="60" width="60" height="54" rx="9" />
      {[74, 87, 100].map((y) => [64, 80, 96].map((x) => <path key={`${x}${y}`} d={`M${x - 3} ${y}h6`} strokeWidth="6" />))}
    </g>
  ),
  godlife: (
    <>
      <path d="M52 98l-9 12M108 98l9 12" />
      <path d="M36 38a18 18 0 0 1 27-21zM124 38a18 18 0 0 0-27-21z" fill={HI} />
      <circle cx="80" cy="64" r="42" />
      <T x={80} y={62} size={25}>5:00</T>
      <T x={80} y={82} size={14}>다시 알림</T>
      <T x={138} y={30} size={15}>z</T>
      <T x={148} y={16} size={20}>Z</T>
    </>
  ),
  "order-for-me": (
    <g transform="rotate(-4 80 60)">
      <rect x="34" y="10" width="92" height="102" rx="8" />
      <T x={80} y={33} size={16}>차림표</T>
      <path d="M46 42h68" strokeWidth="3" />
      <T x={70} y={62} size={15}>돈가스</T>
      <T x={70} y={82} size={15}>칼국수</T>
      <rect x="42" y="88" width="76" height="19" rx="4" fill={HI} stroke="none" />
      <T x={70} y={103} size={15}>아무거나</T>
      <Check x={101} y={98} />
    </g>
  ),
  "bought-or-not": (
    <>
      <path d="M12 18h16l16 58h72l14-44H33" fill="none" />
      <path d="M33 32h97l-14 44H44z" />
      <path d="M62 32l6 44M94 32l-4 44M38 53h85" strokeWidth="3" />
      <circle cx="56" cy="98" r="9" />
      <circle cx="104" cy="98" r="9" />
      <rect x="88" y="8" width="60" height="30" rx="8" fill={HI} />
      <T x={118} y={29} size={16}>3일째</T>
    </>
  ),
  procrastinate: (
    <g transform="rotate(4 80 60)">
      <path d="M34 12h92v72l-24 26H34z" fill={HI} />
      <path d="M126 84h-24v26z" />
      <T x={68} y={35} size={16}>오늘 할 일</T>
      {[52, 72, 92].map((y, i) => (
        <g key={y} strokeWidth="3">
          <rect x="44" y={y - 7} width="13" height="13" rx="3" />
          <path d={`M66 ${y}h${[46, 34, 22][i]}`} />
        </g>
      ))}
    </g>
  ),
  "first-day": (
    <>
      <path d="M58 -6l18 26M102 -6l-18 26" strokeWidth="8" />
      <rect x="40" y="26" width="80" height="90" rx="10" />
      <path d="M40 52V36a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v16z" fill={HI} />
      <rect x="70" y="14" width="20" height="18" rx="5" />
      <T x={80} y={48} size={13}>안녕하세요</T>
      <T x={80} y={83} size={22}>얌전함</T>
      <path d="M50 78l60-7" stroke={RED} strokeWidth="6" />
      <path d="M56 101h48" strokeWidth="3" />
    </>
  ),
  "exam-week": (
    <>
      <rect x="18" y="82" width="82" height="24" rx="5" />
      <path d="M32 82v24" />
      <rect x="26" y="58" width="74" height="24" rx="5" fill={HI} />
      <path d="M40 58v24" />
      <T x={72} y={76} size={13}>시험 범위</T>
      <path d="M116 70L100 8" strokeWidth="6" />
      <path d="M105 68l24-7 17 45-32 8z" />
      <path d="M120 82l5 27M130 78l8 28" strokeWidth="3" />
    </>
  ),
  dopamine: (
    <g transform="rotate(-6 80 60)">
      <rect x="50" y="6" width="62" height="108" rx="12" />
      <rect x="58" y="16" width="46" height="88" rx="5" fill={INK} stroke="none" />
      <path d="M73 48v24l20-12z" fill={HI} stroke="none" />
      <path d="M65 93h32" stroke="var(--paper)" strokeWidth="3" />
      <path d="M65 93h22" stroke={RED} strokeWidth="4" />
      <rect x="92" y="4" width="58" height="30" rx="15" fill={RED} />
      <T x={121} y={25} size={16} fill="var(--paper)">12개째</T>
    </g>
  ),
  "crime-record": (
    <>
      <path d="M92 58l46 40" strokeWidth="11" />
      <g transform="rotate(41 74 44)">
        <rect x="42" y="26" width="64" height="36" rx="5" />
        <rect x="34" y="20" width="14" height="48" rx="5" fill={HI} />
        <rect x="100" y="20" width="14" height="48" rx="5" fill={HI} />
      </g>
      <rect x="20" y="96" width="74" height="15" rx="5" />
    </>
  ),
  "phone-age": (
    <g transform="rotate(5 80 60)">
      <rect x="46" y="6" width="68" height="108" rx="12" />
      <rect x="55" y="18" width="50" height="66" rx="5" fill={HI} strokeWidth="3" />
      <T x={80} y={70} size={52}>가</T>
      <path d="M58 98h44" strokeWidth="3" />
      <circle cx="96" cy="98" r="7" fill={INK} />
    </g>
  ),
  "crush-tell": (
    <>
      <path d={bubble(28, 14, 104, 74)} />
      <path d="M80 76C54 58 56 36 70 36c6 0 9 4 10 8 1-4 4-8 10-8 14 0 16 22-10 40z" fill={RED} />
    </>
  ),
  "ex-files": (
    <>
      <g transform="rotate(-8 56 60)">
        <path d="M22 14h52l-8 20 10 18-10 20 8 34H22z" />
        <path d="M31 24h36l-4 10 8 18-6 14 2 14H31z" fill={HI} strokeWidth="3" />
      </g>
      <g transform="rotate(9 108 60)">
        <path d="M92 14h44v92H92l-8-34 10-20-10-18z" />
        <path d="M95 24h32v56H93l-2-10 10-18-10-18z" fill={HI} strokeWidth="3" />
      </g>
    </>
  ),
  spicy: (
    <>
      <path d="M116 34c6 40-26 74-88 72 34-10 44-30 48-58 3-18 34-26 40-14z" fill={RED} />
      <path d="M98 28c-8-2-14 4-20 12 10-2 14 4 20 2 6 4 12 0 22 4-2-10-10-18-22-18z" fill={HI} />
      <path d="M100 28c0-10 6-17 16-18" fill="none" strokeWidth="6" />
      <path d="M88 58c-3 14-10 24-20 31" fill="none" stroke="var(--paper)" />
    </>
  ),
  versus: (
    <>
      <g transform="rotate(-8 46 60)">
        <rect x="16" y="22" width="56" height="76" rx="9" fill={HI} />
        <T x={44} y={67} size={20}>나</T>
      </g>
      <g transform="rotate(8 114 60)">
        <rect x="88" y="22" width="56" height="76" rx="9" />
        <T x={116} y={67} size={20}>너</T>
      </g>
      <circle cx="80" cy="60" r="20" fill={INK} />
      <T x={80} y={67} size={19} fill="var(--paper)">VS</T>
    </>
  ),
  suggest: (
    <>
      <path d="M30 18h84v90H30z" />
      <T x={72} y={44} size={16}>이런 거</T>
      <path d="M44 60h50M44 76h36M44 92h22" strokeWidth="3" />
      <g transform="rotate(38 116 66)">
        <path d="M106 18h20v66l-10 18-10-18z" fill={HI} />
        <path d="M106 30h20M106 84h20" />
      </g>
    </>
  ),
};

/** 그림을 아직 그리지 않은 편. 닫힌 파일이 대신 놓인다. */
const FALLBACK = (
  <>
    <path d="M26 34a8 8 0 0 1 8-8h28l10 12h54a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" />
    <T x={80} y={86} size={36}>?</T>
  </>
);

/**
 * 편마다 하나씩 있는 증거물 그림. 혐의에 나오는 물건을 그대로 그린다("넵."의 마침표, 사흘째 담긴 장바구니).
 * 꾸밈이라 화면 읽기 프로그램은 건너뛴다. 크기는 쓰는 쪽에서 정한다.
 * @param of 편의 slug나 알림판의 id
 */
export function Evidence({ of, className = "" }: { of: string; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className={`block overflow-visible ${className}`} fill="var(--paper)" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      {DRAWINGS[of] ?? FALLBACK}
    </svg>
  );
}
