import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import type { Face } from "../lib/content/types.ts";
import { FACE_PARTS, faceDataUrl, faceSvg, GHOST, peekingFace, startledFace } from "../lib/face/index.ts";

/** 200×200 틀의 사방에 여백 10을 두고 그렸을 때, 여백에 칠해진 점의 수 */
async function paintedOutside(svg: string): Promise<number> {
  const wide = svg.replace('viewBox="0 0 200 200"', 'width="220" height="220" viewBox="-10 -10 220 220"');
  const { data, info } = await sharp(Buffer.from(wide)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 220);
  let count = 0;
  for (let y = 0; y < 220; y++) {
    for (let x = 0; x < 220; x++) {
      const inside = x >= 10 && x < 210 && y >= 10 && y < 210;
      if (!inside && data[(y * 220 + x) * 4 + 3] > 0) count++;
    }
  }
  return count;
}

test("어떤 모양에 어떤 소품을 붙여도 틀 밖으로 나가지 않는다", async () => {
  const cases = FACE_PARTS.shape.flatMap((shape) =>
    [undefined, ...FACE_PARTS.extras].map((extra) => ({ shape, extra })),
  );
  await Promise.all(
    cases.map(async ({ shape, extra }) => {
      const svg = faceSvg({ shape, color: "red", eyes: "wide", mouth: "laugh", extras: extra && [extra] });
      assert.equal(await paintedOutside(svg), 0, `${shape} + ${extra}`);
    }),
  );
});

test("눈과 입은 늘 몸 안에 있다", async () => {
  // 몸을 지웠을 때 남는 그림(눈, 입)이 전부 몸 위에 있는지 본다.
  const alpha = async (svg: string) =>
    (await sharp(Buffer.from(svg)).resize(200, 200).ensureAlpha().raw().toBuffer()).filter((_, i) => i % 4 === 3);
  const bodies = FACE_PARTS.shape.map((shape) => {
    const svg = faceSvg({ shape, color: "red", eyes: "dot", mouth: "flat" });
    return { shape, svg: `${/^<svg[^>]*><path[^>]*>/.exec(svg)![0]}</svg>` };
  });
  const features = Array.from({ length: 8 }, (_, i) => {
    const svg = faceSvg({ shape: "egg", color: "red", eyes: FACE_PARTS.eyes[i], mouth: FACE_PARTS.mouth[i] });
    return { name: `${FACE_PARTS.eyes[i]}/${FACE_PARTS.mouth[i]}`, svg: svg.replace(/(<svg[^>]*>)<path[^>]*>/, "$1") };
  });
  const drawn = await Promise.all(features.map(async ({ name, svg }) => ({ name, pixels: await alpha(svg) })));
  for (const body of bodies) {
    const mask = await alpha(body.svg);
    for (const { name, pixels } of drawn) {
      assert.ok(pixels.some((value) => value > 0), name);
      assert.ok(pixels.every((value, i) => value === 0 || mask[i] > 0), `${body.shape}: ${name}`);
    }
  }
});

test("같은 값이면 같은 그림이고, 값 하나만 달라도 다른 그림이다", () => {
  const face = { shape: "egg", color: "yellow", eyes: "dot", mouth: "smile", extras: ["blush"] } as const;
  const base = faceSvg({ ...face, extras: ["blush"] });
  assert.equal(faceSvg({ ...face, extras: ["blush"] }), base);
  const others = [
    faceSvg({ ...face, extras: ["blush"], shape: "star" }),
    faceSvg({ ...face, extras: ["blush"], color: "white" }),
    faceSvg({ ...face, extras: ["blush"], eyes: "shut" }),
    faceSvg({ ...face, extras: ["blush"], mouth: "oh" }),
    faceSvg({ ...face, extras: [] }),
  ];
  assert.equal(new Set([base, ...others]).size, 6);
});

test("data 주소에는 크기가 적혀 있고 다시 풀면 같은 그림이다", () => {
  const face = { shape: "drop", color: "sky", eyes: "cross", mouth: "oh", extras: ["phone"] } as const;
  const url = faceDataUrl({ ...face, extras: ["phone"] }, 640);
  const svg = decodeURIComponent(url.slice("data:image/svg+xml,".length));
  assert.match(svg, /^<svg width="640" height="640" /);
  assert.equal(svg.replace(' width="640" height="640"', ""), faceSvg({ ...face, extras: ["phone"] }));
});

test("고른 순간과 다 본 순간의 얼굴은 같은 얼굴에서 눈만 바뀐다", () => {
  const face: Face = { shape: "blob", color: "blue", eyes: "side", mouth: "flat", extras: ["phone", "sweat"] };
  assert.deepEqual(startledFace({ ...face, eyes: "dot" }), { ...face, eyes: "wide" });
  assert.deepEqual(startledFace(face), { ...face, eyes: "happy" }, "흰자가 보이는 곁눈이면 웃는 눈");
  assert.deepEqual(startledFace({ ...face, eyes: "wide" }), { ...face, eyes: "happy" }, "원래 크게 뜬 눈이면 웃는 눈");
  assert.deepEqual(peekingFace({ ...face, eyes: "dot" }), { ...face, eyes: "side" });
  for (const eyes of FACE_PARTS.eyes) {
    const startled = startledFace({ ...face, eyes });
    assert.notEqual(startled.eyes, eyes, `${eyes}: 고르면 눈이 바뀐다`);
    assert.ok(FACE_PARTS.eyes.includes(startled.eyes));
  }
  assert.equal(face.eyes, "side", "원래 얼굴은 그대로");
  assert.ok(faceSvg(GHOST).startsWith("<svg"));
});
