/** 브라우저에서 대결 한 장을 그린다. 서버로 아무것도 보내지 않는다. 글꼴과 얼굴은 보통 저장 이미지(render.ts)와 같다. */
import { faceDataUrl } from "../face/index.ts";
import { CARD_HEIGHT, CARD_WIDTH } from "./layout.ts";
import { font, loadImage } from "./render.ts";
import { layoutVersus, type VersusSpec } from "./versus.ts";

export async function renderVersus(spec: VersusSpec): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available");

  const titles = [spec.headline, spec.me.title, spec.friend.title, "VS"].join("");
  const body = [spec.eyebrow, spec.line, spec.me.who, spec.friend.who].join("");
  await Promise.all([
    document.fonts.load(font(100, "title"), titles),
    document.fonts.load(font(100, "body"), `${body}abcdefghijklmnopqrstuvwxyz0123456789.-`),
  ]).catch(() => {});

  const { ink, paper, ops } = layoutVersus(spec, (text, size, role) => {
    context.font = font(size, role);
    return context.measureText(text).width;
  });

  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const op of ops) {
    if (op.kind === "fill") {
      context.fillStyle = op.color;
      context.fillRect(op.x, op.y, op.width, op.height);
    } else if (op.kind === "face") {
      // 결과 화면의 sticker처럼 흰 칼선과 바닥 그림자를 두른다(render.ts와 같은 방식).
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
    } else if (op.kind === "badge") {
      // 흰 칼선을 두른 검은 동그라미. 색 위가 아니라 검은 바탕이라 글자는 흰색이다.
      context.fillStyle = paper;
      context.beginPath();
      context.arc(op.x, op.y, op.radius + 8, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = ink;
      context.beginPath();
      context.arc(op.x, op.y, op.radius, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = paper;
      context.font = font(op.size, "title");
      context.fillText(op.text, op.x, op.y);
    } else {
      context.fillStyle = ink;
      context.font = font(op.size, op.font);
      context.fillText(op.text, op.x, op.y);
    }
  }
  return canvas;
}
