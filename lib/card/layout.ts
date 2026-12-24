/** 저장 이미지(1080×1920)의 배치. 기울어진 판정서 한 장에 혐의, 결과 이름, 한 줄, 자랑할 점(또는 추가 증거)이 들어간다. */
import type { Reason } from "../content/score.ts";
import type { TopicKey } from "../content/topics.ts";
import type { Spicy } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import {
  drawStack,
  INNER_WIDTH,
  INNER_X,
  layoutSheet,
  linesPart,
  MAX_INNER_HEIGHT,
  type Measure,
  type Part,
  SHEET_TEXT,
  type SheetLayout,
  stackHeight,
  type StampOp,
  textPart,
  type TextStyle,
} from "./sheet.ts";
import { fitName } from "./text.ts";

export interface CardSpec {
  /** 콘텐츠 제목. 판정서의 색인에 적는다. */
  eyebrow: string;
  /** 혐의 한 줄 */
  charge: string;
  topic: TopicKey;
  /** 사건 번호. "No.006" */
  caseNo?: string;
  /** 결과의 한 줄 아래의 작은 글. 예: "5단계 중 4단계", "15문항 중 9개 맞힘" */
  label?: string;
  /** 몇 단계 중 몇 단계(1부터). 있으면 label 옆에 칸으로도 그린다. */
  stage?: { at: number; of: number };
  /** "혐의 인정" 도장. 유형·단계 편에만 찍는다. */
  stamp?: boolean;
  /** 결과 이름. 가장 크게 보인다. */
  title: string;
  /** 결과의 한 줄 */
  say: string;
  /** 자랑할 점 */
  brag: string;
  /** 이 결과를 가른 내 답. 이 기기에서 한 사람에게만 있다. 자리가 모자라면 질문부터 빠진다. */
  answer?: Reason;
  /** 매운맛을 고른 사람만. 있으면 자랑할 점과 내 답 자리에 추가 증거 셋과 변호 한 줄이 들어간다. */
  spicy?: Spicy;
}

export const BRAG_HEADING = "자랑할 점";
/** 매운맛 줄 셋 위의 머리말. 결과 화면이 쓴다. 그림에는 혐의가 이미 "너 혹시"로 시작해 넣지 않는다. */
export const SPICY_LEAD = "너 혹시…";
export const SPICY_HEADING = "추가 증거 3건";
export const DEFENSE_HEADING = "변호";
/** 질문을 뺐을 때 답 위에 적는다. */
export const ANSWER_HEADING = "내가 고른 답";
export const STAMP_TEXT = "혐의 인정";
const CHARGE_HEADING = "혐의";
const TITLE_HEADING = "판정";

/** 결과 이름의 글자 크기. 자리가 되는 만큼 max까지 키운다. min보다 작아지면 FITS의 다음 단계로 간다. */
export const NAME = { max: 184, min: 112, leading: 1.08 } as const;
/** 매운맛은 글이 넷(증거 셋과 변호) 더 있어 이름이 조금 더 작아져도 된다. */
export const MIN_SPICY_NAME = 106;

/**
 * 판정서에 무엇을 얼마나 크게 넣을지. 앞에서부터 해 보고 이름이 충분히 크게 남는 첫 번째를 쓴다.
 * 질문을 빼고, 답은 남긴 채 나머지 글을 0.9배로 줄이고, 그래도 모자라면 답을 빼고 1배부터 0.9배, 0.8배로 줄인다.
 */
const FITS: readonly { answer: "full" | "choice" | "none"; scale: number }[] = [
  { answer: "full", scale: 1 },
  { answer: "choice", scale: 1 },
  { answer: "choice", scale: 0.9 },
  { answer: "none", scale: 1 },
  { answer: "none", scale: 0.9 },
  { answer: "none", scale: 0.8 },
];

/** 도장은 "판정" 줄의 오른쪽에 찍는다. */
const STAMP = { size: 50, padX: 24, height: 80, rotate: -7 };
/** 글이 적어 자리가 남으면 큰 칸 사이를 이만큼까지 벌린다. */
const MAX_STRETCH = 22;

/** 둥근 바탕 칸에 글을 쌓는다. */
function panel(parts: readonly Part[], { color, gap, padY }: { color: string; gap: number; padY: number }): Part {
  const height = stackHeight(parts) + padY * 2;
  return {
    gap,
    height,
    draw: (y) => [{ kind: "box", x: INNER_X, y, width: INNER_WIDTH, height, radius: 24, color }, ...drawStack(parts, y + padY)],
  };
}
const PANEL_PAD = 32;

export function layoutCard(spec: CardSpec, measure: Measure): SheetLayout {
  const { spicy } = spec;
  // 매운맛 카드에는 내가 고른 답이 들어가지 않는다.
  const answer = spec.answer?.choice && !spicy ? spec.answer : undefined;

  const attempt = ({ answer: keep, scale }: (typeof FITS)[number]) => {
    const text = (value: string, style: TextStyle) => textPart(value, { ...style, size: Math.round(style.size * scale) }, measure);
    const heading = (value: string, gap = 0, color: string = BASE.muted, x = INNER_X) => text(value, { size: 30, leading: 1.3, role: "strong", gap, color, x });

    const charge = [heading(CHARGE_HEADING), text(spec.charge, { size: 50, leading: 1.24, role: "title", gap: 6 })];
    const rule: Part = { gap: 26, height: 4, draw: (y) => [{ kind: "box", x: INNER_X, y, width: INNER_WIDTH, height: 4, radius: 2, color: BASE.ink }] };
    const say = text(spec.say, { size: 42, leading: 1.38, role: "body", gap: 16 });
    const score = scorePart(spec, scale, measure);
    const extra = spicy ? spicyPart(spicy, text, scale) : bragPart(spec.brag, answer, keep, text);

    const verdict = heading(TITLE_HEADING, 18);
    const sections = (name: Part) => [...charge, rule, name, say, ...score, extra];
    const rest = stackHeight(sections({ gap: 0, height: 0, draw: () => [] })) + verdict.gap;
    const { name, size } = namePart(spec, verdict, MAX_INNER_HEIGHT - rest, measure);

    const build = () => {
      const parts = sections(name);
      // 혐의 아래 선, 판정, 단계, 아래 칸 앞에서만 벌린다.
      const loose = new Set<Part>([rule, name, ...score, extra]);
      const stretch = Math.min(MAX_STRETCH, Math.max(0, MAX_INNER_HEIGHT - stackHeight(parts)) / loose.size);
      return layoutSheet(spec, parts.map((part) => (loose.has(part) ? { ...part, gap: part.gap + stretch } : part)), measure);
    };
    return { size, build };
  };

  // 답이 없으면 답을 줄이는 단계는 건너뛴다. 끝까지 안 맞으면 마지막 것을 쓰고 이름이 더 작아진다.
  const fits = FITS.filter((fit) => (answer ? true : fit.answer === "none")).map(attempt);
  const least = spicy ? MIN_SPICY_NAME : NAME.min;
  return (fits.find((fit) => fit.size >= least) ?? fits[fits.length - 1]).build();
}

/**
 * "판정"과 형광펜을 그은 결과 이름. 도장이 있으면 이름의 첫 줄 옆에 걸쳐 찍거나, 그 줄이 길면 이름 위에 한 줄 자리를 낸다.
 * 둘 가운데 이름이 커지는 쪽을 고른다.
 */
function namePart({ title, stamp }: CardSpec, heading: Part, room: number, measure: Measure): { name: Part; size: number } {
  const em = (text: string) => measure(text, 100, "title") / 100;
  const width = measure(STAMP_TEXT, STAMP.size, "title") + STAMP.padX * 2;
  const angle = (Math.abs(STAMP.rotate) * Math.PI) / 180;
  const box = { width: width * Math.cos(angle) + STAMP.height * Math.sin(angle), height: STAMP.height * Math.cos(angle) + width * Math.sin(angle) };
  const place = (row: number, firstWidth = INNER_WIDTH) => ({
    row,
    fit: fitName(title, { width: INNER_WIDTH, height: room - row, max: NAME.max, leading: NAME.leading, firstWidth }, em),
  });
  const plain = heading.height + 6;
  const [{ row, fit }] = stamp
    ? [place(plain, INNER_WIDTH - box.width - 20), place(box.height + 2)].sort((a, b) => b.fit.size - a.fit.size)
    : [place(plain)];
  const lines = linesPart(fit.lines, { size: fit.size, leading: NAME.leading, role: "title", highlight: true }, measure);
  return {
    size: fit.size,
    name: {
      gap: heading.gap,
      height: row + lines.height,
      draw: (y) => {
        const mark: StampOp = { kind: "stamp", cx: INNER_X + INNER_WIDTH - box.width / 2, cy: y + box.height / 2 - 4, width, height: STAMP.height, rotate: STAMP.rotate, text: STAMP_TEXT, size: STAMP.size };
        return [...heading.draw(y), ...lines.draw(y + row), ...(stamp ? [mark] : [])];
      },
    },
  };
}

/** 단계나 맞힌 개수 한 줄. 단계는 옆에 칸으로도 그린다. 낮게 나와도 결과 이름이 먼저 읽히게 작게 둔다. */
function scorePart({ label, stage }: CardSpec, scale: number, measure: Measure): Part[] {
  if (!label) return [];
  const size = Math.round(34 * scale);
  const height = 44 * scale;
  const cells = stage ? { width: 84 * scale, height: 26 * scale, gap: 10 * scale } : undefined;
  const x = INNER_X + (stage && cells ? stage.of * (cells.width + cells.gap) + 12 : 0);
  return [
    {
      gap: 20,
      height,
      draw: (y) => [
        ...(stage && cells
          ? Array.from({ length: stage.of }, (_, i) => ({
              kind: "box" as const,
              x: INNER_X + i * (cells.width + cells.gap),
              y: y + (height - cells.height) / 2,
              width: cells.width,
              height: cells.height,
              radius: 8,
              color: i + 1 < stage.at ? BASE.ink : i + 1 === stage.at ? BASE.hi : BASE.line,
              ...(i + 1 === stage.at && { border: { width: 5, color: BASE.ink } }),
            }))
          : []),
        ...linesPart([label], { size, leading: height / size, role: "strong", x }, measure).draw(y),
      ],
    },
  ];
}

type Text = (value: string, style: TextStyle) => Part;
const IN_PANEL = { x: INNER_X + PANEL_PAD, width: INNER_WIDTH - PANEL_PAD * 2 };

/** 자랑할 점, 그 아래 점선과 내가 고른 답 */
function bragPart(brag: string, answer: Reason | undefined, keep: (typeof FITS)[number]["answer"], text: Text): Part {
  const heading = (value: string, gap = 0) => text(value, { size: 30, leading: 1.3, role: "strong", color: BASE.muted, gap, ...IN_PANEL });
  const strong = (value: string) => text(value, { size: 42, leading: 1.36, role: "strong", gap: 4, ...IN_PANEL });
  const dash: Part = { gap: 22, height: 3, draw: (y) => [{ kind: "dash", x: IN_PANEL.x, y: y + 1.5, width: IN_PANEL.width }] };
  const picked =
    answer && keep !== "none"
      ? [
          dash,
          keep === "full" ? text(answer.question, { size: 32, leading: 1.36, role: "body", color: BASE.muted, gap: 20, ...IN_PANEL }) : heading(ANSWER_HEADING, 20),
          strong(answer.choice),
        ]
      : [];
  return panel([heading(BRAG_HEADING), strong(brag), ...picked], { color: BASE.desk, gap: 28, padY: 26 });
}

/** 추가 증거 셋과 변호. 번호와 "변호"가 왼쪽 한 줄로 선다. */
function spicyPart(spicy: Spicy, text: Text, scale: number): Part {
  const indent = 78 * scale;
  const row = (mark: string, value: string, style: Pick<TextStyle, "size" | "role" | "gap" | "color">): Part => {
    const leading = 1.32;
    const body = text(value, { leading, ...style, x: IN_PANEL.x + indent, width: IN_PANEL.width - indent });
    const label = text(mark, { ...style, leading: (leading * style.size) / 30, size: 30, role: "strong", color: BASE["spicy-ink"], x: IN_PANEL.x });
    return { ...body, draw: (y) => [...label.draw(y), ...body.draw(y)] };
  };
  return panel(
    [
      text(SPICY_HEADING, { size: 32, leading: 1.3, role: "strong", color: BASE["spicy-ink"], ...IN_PANEL }),
      ...spicy.lines.map((line, i) => row(String(i + 1), line, { size: 38, role: "strong", gap: 12 })),
      row(DEFENSE_HEADING, spicy.defense, { size: 33, role: "body", gap: 18, color: BASE.ink }),
    ],
    { color: BASE["spicy-soft"], gap: 26, padY: 24 },
  );
}

/** 그림에 들어갈 수 있는 모든 글. 글꼴이 글자 묶음별로 나뉘어 있어, 그리기 전에 이 글자들을 모두 받는다. */
export const cardText = ({ eyebrow, charge, caseNo = "", label = "", title, say, brag, answer, spicy }: CardSpec): string =>
  [
    SHEET_TEXT,
    [CHARGE_HEADING, TITLE_HEADING, BRAG_HEADING, ANSWER_HEADING, SPICY_HEADING, DEFENSE_HEADING, STAMP_TEXT].join(""),
    [eyebrow, charge, caseNo, label, title, say, brag].join(""),
    answer ? answer.question + answer.choice : "",
    spicy ? spicy.lines.join("") + spicy.defense : "",
  ].join("");
