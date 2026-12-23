/** 브라우저에서 저장 이미지를 그린다. 서버로 아무것도 보내지 않는다. */
import { faceDataUrl } from "../face/index.ts";
import { ANSWER_HEADING, BRAG_HEADING, CARD_HEIGHT, CARD_WIDTH, type CardSpec, type FontRole, layoutCard } from "./layout.ts";

const FALLBACK = '-apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const font = (size: number, role: FontRole) =>
  role === "title" ? `400 ${size}px "Bagel Fat One", ${FALLBACK}` : `800 ${size}px "Pretendard Variable", ${FALLBACK}`;

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("failed to draw face"));
    image.src = url;
  });
}

/** 모서리가 둥근 네모. roundRect가 없는 브라우저에서도 그려진다. */
function roundedPath(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export async function renderCard(spec: CardSpec): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available");

  // 한글 글꼴은 글자 묶음별로 나뉘어 있어 쓸 글자를 알려 주고 미리 받는다. 못 받으면 기기 글꼴로 그린다.
  const body = [spec.eyebrow, spec.label, spec.say, BRAG_HEADING, spec.brag, ANSWER_HEADING, spec.answer?.question, spec.answer?.choice].join("");
  await Promise.all([
    document.fonts.load(font(100, "title"), spec.title),
    document.fonts.load(font(100, "body"), `${body}abcdefghijklmnopqrstuvwxyz0123456789.-`),
  ]).catch(() => {});

  const { background, ink, paper, muted, ops } = layoutCard(spec, (text, size, role) => {
    context.font = font(size, role);
    return context.measureText(text).width;
  });

  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const op of ops) {
    if (op.kind === "face") {
      // 결과 화면의 sticker처럼 흰 칼선과 바닥 그림자를 두른다. 얼굴 모양의 그림자를 사방으로 흰색으로 찍어 칼선을 만든다.
      const image = await loadImage(faceDataUrl(op.face, op.size));
      const cut = Math.round(op.size / 26);
      context.save();
      context.shadowColor = `${ink}38`;
      context.shadowBlur = 18;
      context.shadowOffsetY = cut * 2;
      context.drawImage(image, op.x, op.y, op.size, op.size);
      context.shadowColor = paper;
      context.shadowBlur = 0;
      for (const [dx, dy] of [[cut, 0], [-cut, 0], [0, cut], [0, -cut]]) {
        context.shadowOffsetX = dx;
        context.shadowOffsetY = dy;
        context.drawImage(image, op.x, op.y, op.size, op.size);
      }
      context.restore();
      context.drawImage(image, op.x, op.y, op.size, op.size);
    } else if (op.kind === "note") {
      // 바닥 그림자를 드리운 흰 칼선을 먼저 깔고, 그 위에 테두리 두른 흰 종이를 놓는다. 결과 화면의 sticker-box와 같은 모양이다.
      context.save();
      context.shadowColor = `${ink}38`; // 잉크의 22%
      context.shadowBlur = 18;
      context.shadowOffsetY = 14;
      context.fillStyle = paper;
      roundedPath(context, op.x - op.cut, op.y - op.cut, op.width + op.cut * 2, op.height + op.cut * 2, op.radius + op.cut);
      context.fill();
      context.restore();
      context.fillStyle = ink;
      roundedPath(context, op.x, op.y, op.width, op.height, op.radius);
      context.fill();
      context.fillStyle = paper;
      roundedPath(context, op.x + op.border, op.y + op.border, op.width - op.border * 2, op.height - op.border * 2, op.radius - op.border);
      context.fill();
    } else if (op.kind === "rule") {
      context.strokeStyle = muted;
      context.lineWidth = 3;
      context.setLineDash([12, 10]);
      context.beginPath();
      context.moveTo(op.x, op.y);
      context.lineTo(op.x + op.width, op.y);
      context.stroke();
      context.setLineDash([]);
    } else {
      context.fillStyle = op.muted ? muted : ink;
      context.font = font(op.size, op.font);
      context.fillText(op.text, op.x, op.y);
    }
  }
  return canvas;
}
