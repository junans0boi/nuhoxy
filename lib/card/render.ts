/** 브라우저에서 카드를 그린다(C3). 서버로 아무것도 보내지 않는다. */
import { SITE_HOST, SITE_NAME } from "../site.ts";
import { CARD_COLORS, CARD_HEIGHT, CARD_WIDTH, type CardSpec, layoutCard, type TextOp } from "./layout.ts";

const FONT_FAMILY =
  '"Pretendard Variable", -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

const font = (size: number, weight: number) => `${weight} ${size}px ${FONT_FAMILY}`;

export async function renderCard(spec: CardSpec): Promise<HTMLCanvasElement> {
  // 한글 글꼴은 글자 묶음별로 나뉘어 있어, 쓸 글자를 알려 주고 미리 받는다.
  const text = [spec.title, spec.eyebrow, spec.score, spec.description, spec.punchline, SITE_NAME, SITE_HOST, "…"].join("");
  await Promise.all(
    [400, 700, 800].map((weight) => document.fonts.load(`${weight} 48px "Pretendard Variable"`, text)),
  ).catch(() => {}); // 글꼴을 못 받아도 기기 글꼴로 그린다.

  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available");

  const ops = layoutCard(spec, (value, size, weight) => {
    context.font = font(size, weight);
    return context.measureText(value).width;
  });

  context.fillStyle = CARD_COLORS.bg;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.textAlign = "center";
  context.textBaseline = "middle";

  const draw = (op: TextOp) => {
    context.font = font(op.size, op.weight);
    context.fillStyle = op.color;
    context.fillText(op.text, op.x, op.y);
  };

  const center = CARD_WIDTH / 2;
  draw({ text: SITE_NAME, x: center, y: 240, size: 48, weight: 800, color: CARD_COLORS.muted });
  ops.forEach(draw);
  draw({ text: SITE_HOST, x: center, y: 1790, size: 36, weight: 700, color: CARD_COLORS.muted });

  return canvas;
}
