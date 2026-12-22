/** 브라우저에서 저장 이미지를 그린다. 서버로 아무것도 보내지 않는다. */
import { faceDataUrl } from "../face/index.ts";
import { CARD_HEIGHT, CARD_WIDTH, type CardSpec, type FontRole, layoutCard } from "./layout.ts";

const FALLBACK = '-apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const font = (size: number, role: FontRole) =>
  role === "title" ? `400 ${size}px "Bagel Fat One", ${FALLBACK}` : `800 ${size}px "Pretendard Variable", ${FALLBACK}`;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("failed to draw face"));
    image.src = url;
  });
}

export async function renderCard(spec: CardSpec): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available");

  // 한글 글꼴은 글자 묶음별로 나뉘어 있어 쓸 글자를 알려 주고 미리 받는다. 못 받으면 기기 글꼴로 그린다.
  await Promise.all([
    document.fonts.load(font(100, "title"), spec.title),
    document.fonts.load(font(100, "body"), spec.eyebrow + (spec.label ?? "") + spec.say + "abcdefghijklmnopqrstuvwxyz0123456789.-"),
  ]).catch(() => {});

  const { background, ink, ops } = layoutCard(spec, (text, size, role) => {
    context.font = font(size, role);
    return context.measureText(text).width;
  });

  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.fillStyle = ink;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const op of ops) {
    if (op.kind === "face") {
      context.drawImage(await loadImage(faceDataUrl(op.face, op.size)), op.x, op.y, op.size, op.size);
    } else {
      context.font = font(op.size, op.font);
      context.fillText(op.text, op.x, op.y);
    }
  }
  return canvas;
}
