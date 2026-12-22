/** 브라우저에서 카드를 그린다(C3). 서버로 아무것도 보내지 않는다. */
import { SITE_HOST, SITE_NAME } from "../site.ts";
import { CARD_HEIGHT, CARD_WIDTH, type CardOp, type CardSpec, layoutCard } from "./layout.ts";

const FONT_FAMILY =
  '"Pretendard Variable", -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

const font = (size: number, weight: number) => `${weight} ${size}px ${FONT_FAMILY}`;

/** letterSpacing이 없는 브라우저도 있다(그때는 기본 간격으로 그린다). */
type Context = CanvasRenderingContext2D & { letterSpacing?: string };

export async function renderCard(spec: CardSpec): Promise<HTMLCanvasElement> {
  // 한글 글꼴은 글자 묶음별로 나뉘어 있어, 쓸 글자를 알려 주고 미리 받는다.
  const text = [spec.title, spec.eyebrow, spec.score, spec.description, spec.punchline, SITE_NAME, SITE_HOST, "링크 스티커 자리“”…"].join("");
  await Promise.all(
    [500, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 48px "Pretendard Variable"`, text)),
  ).catch(() => {}); // 글꼴을 못 받아도 기기 글꼴로 그린다.

  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d") as Context | null;
  if (!context) throw new Error("canvas is not available");

  // 줄바꿈은 기본 간격으로 잰다. 좁히는 간격(음수)이라 그릴 때 더 넓어지지 않는다.
  const ops = layoutCard(spec, (value, size, weight) => {
    context.font = font(size, weight);
    return context.measureText(value).width;
  });

  context.textAlign = "center";
  context.textBaseline = "middle";
  ops.forEach((op) => draw(context, op));
  return canvas;
}

function draw(context: Context, op: CardOp) {
  if (op.kind === "box") {
    roundRect(context, op.x, op.y, op.width, op.height, op.radius);
    if (op.fill) {
      context.fillStyle = op.fill;
      context.fill();
    }
    if (op.stroke) {
      context.strokeStyle = op.stroke;
      context.lineWidth = op.lineWidth ?? 1;
      context.setLineDash(op.dash ?? []);
      context.stroke();
      context.setLineDash([]);
    }
    return;
  }
  context.font = font(op.size, op.weight);
  context.fillStyle = op.color;
  if ("letterSpacing" in context) context.letterSpacing = `${(op.tracking ?? 0) * op.size}px`;
  context.fillText(op.text, op.x, op.y);
}

/** roundRect가 없는 브라우저(iOS 15 등)도 있어 직접 그린다. */
function roundRect(context: Context, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}
