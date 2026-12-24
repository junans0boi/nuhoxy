/** 브라우저에서 저장 이미지를 그린다. 서버로 아무것도 보내지 않는다. */
import { BASE } from "../design/colors.ts";
import { evidenceImage } from "../design/evidence-image.ts";
import { type CardSpec, cardText, layoutCard } from "./layout.ts";
import { type BoxOp, CARD_HEIGHT, CARD_WIDTH, type FontRole, type Measure, SHEET, type SheetLayout, type SheetOp, type StampOp, type TextOp } from "./sheet.ts";

const FALLBACK = '-apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
/** 굵기와 자간(em). 화면의 font-title과 같은 느낌이다. */
const FONT: Record<FontRole, { weight: number; tracking: number }> = {
  title: { weight: 900, tracking: -0.035 },
  strong: { weight: 800, tracking: -0.025 },
  body: { weight: 700, tracking: -0.025 },
};
const ROLES = Object.keys(FONT) as FontRole[];
const fontOf = (size: number, role: FontRole) => `${FONT[role].weight} ${size}px "Pretendard Variable", ${FALLBACK}`;

function setFont(context: CanvasRenderingContext2D, size: number, role: FontRole) {
  context.font = fontOf(size, role);
  // 자간을 모르는 브라우저에서는 조금 넓게 그려진다. 너비도 같은 상태로 재므로 넘치지 않는다.
  if ("letterSpacing" in context) context.letterSpacing = `${(size * FONT[role].tracking).toFixed(2)}px`;
}

/** 모서리가 둥근 네모. roundRect가 없는 브라우저에서도 그려진다. */
function roundedPath(context: CanvasRenderingContext2D, { x, y, width, height, radius }: Pick<BoxOp, "x" | "y" | "width" | "height" | "radius">) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawText(context: CanvasRenderingContext2D, { text, x, y, size, role, color, align, highlight }: TextOp) {
  if (highlight) {
    const bleed = size * 0.05;
    context.fillStyle = BASE.hi;
    context.fillRect(x - bleed, y + size * 0.08, highlight + bleed * 2, size * 0.42);
  }
  setFont(context, size, role);
  context.fillStyle = color;
  context.textAlign = align;
  context.fillText(text, x, y);
}

function drawBox(context: CanvasRenderingContext2D, box: BoxOp) {
  roundedPath(context, box);
  context.fillStyle = box.border?.color ?? box.color;
  context.fill();
  if (!box.border) return;
  const { width } = box.border;
  roundedPath(context, { x: box.x + width, y: box.y + width, width: box.width - width * 2, height: box.height - width * 2, radius: Math.max(0, box.radius - width) });
  context.fillStyle = box.color;
  context.fill();
}

/** 이중선 네모 안의 글. 종이에 스민 잉크처럼 아래 글자와 겹쳐 찍힌다. */
function drawStamp(context: CanvasRenderingContext2D, { cx, cy, width, height, rotate, text, size }: StampOp) {
  context.save();
  context.translate(cx, cy);
  context.rotate((rotate * Math.PI) / 180);
  context.globalCompositeOperation = "multiply";
  context.strokeStyle = BASE.spicy;
  context.lineWidth = 4;
  for (const inset of [2, 10]) {
    roundedPath(context, { x: -width / 2 + inset, y: -height / 2 + inset, width: width - inset * 2, height: height - inset * 2, radius: 14 - inset / 2 });
    context.stroke();
  }
  drawText(context, { kind: "text", text, x: 0, y: 2, size, role: "title", color: BASE.spicy, align: "center" });
  context.restore();
}

function drawOp(context: CanvasRenderingContext2D, op: SheetOp, art: ReadonlyMap<string, HTMLImageElement>) {
  if (op.kind === "text") drawText(context, op);
  else if (op.kind === "box") drawBox(context, op);
  else if (op.kind === "art") {
    const image = art.get(op.of);
    if (image) context.drawImage(image, op.x, op.y, op.width, op.height);
  } else if (op.kind === "stamp") drawStamp(context, op);
  else {
    context.strokeStyle = BASE.muted;
    context.lineWidth = 3;
    context.setLineDash([12, 10]);
    context.beginPath();
    context.moveTo(op.x, op.y);
    context.lineTo(op.x + op.width, op.y);
    context.stroke();
    context.setLineDash([]);
  }
}

/** 색인이 튀어나온 흰 종이. 색인과 머리는 편의 색이다. */
function drawSheet(context: CanvasRenderingContext2D, { x, y, width, height, tab, head }: SheetLayout["sheet"]) {
  const { radius } = SHEET;
  context.fillStyle = head.color;
  roundedPath(context, { x, y: y - tab.height, width: tab.width, height: tab.height + radius * 2, radius: 24 });
  context.fill();
  roundedPath(context, { x, y, width, height, radius });
  context.fill();
  // 머리 아래는 같은 모서리로 잘라 낸 흰 종이
  context.save();
  roundedPath(context, { x, y, width, height, radius });
  context.clip();
  context.fillStyle = BASE.paper;
  context.fillRect(x, y + head.height, width, height - head.height);
  context.restore();
}

/** 그림을 그리기 전에 받아 둔다. 못 받으면 그 자리를 비우고 나머지를 그린다. */
async function loadArt(ops: readonly SheetOp[]): Promise<Map<string, HTMLImageElement>> {
  const loaded = await Promise.all(
    ops.map(async (op): Promise<[string, HTMLImageElement][]> => {
      if (op.kind !== "art") return [];
      const image = new Image();
      image.src = evidenceImage(op.of, op.width);
      return image.decode().then(
        () => [[op.of, image]],
        () => [],
      );
    }),
  );
  return new Map(loaded.flat());
}

/**
 * 배치를 받아 캔버스에 그린다.
 * @param text 그림에 들어갈 수 있는 모든 글. 한글 글꼴은 글자 묶음별로 나뉘어 있어, 쓸 글자를 알려 주고 그 묶음을 모두 받은 뒤 잰다.
 *   못 받으면 기기 글꼴로 그린다.
 */
export async function renderSheet(text: string, layout: (measure: Measure) => SheetLayout): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available");

  await Promise.all(ROLES.map((role) => document.fonts.load(fontOf(100, role), text))).catch(() => {});

  const { background, sheet, ops, desk } = layout((line, size, role) => {
    setFont(context, size, role);
    return context.measureText(line).width;
  });

  const art = await loadArt(ops);

  context.textBaseline = "middle";
  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  desk.forEach((op) => drawText(context, op));

  const center = { x: sheet.x + sheet.width / 2, y: sheet.y + sheet.height / 2 };
  context.translate(center.x, center.y);
  context.rotate((sheet.rotate * Math.PI) / 180);
  context.translate(-center.x, -center.y);
  drawSheet(context, sheet);
  ops.forEach((op) => drawOp(context, op, art));
  return canvas;
}

export const renderCard = (spec: CardSpec): Promise<HTMLCanvasElement> => renderSheet(cardText(spec), (measure) => layoutCard(spec, measure));
