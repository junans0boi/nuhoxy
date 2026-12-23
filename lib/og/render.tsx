/** OG 이미지를 그린다. opengraph-image 파일에서만 쓰며 빌드 때 실행된다. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { COLORS } from "../content/types.ts";
import { BASE } from "../design/colors.ts";
import { faceDataUrl } from "../face/index.ts";
import { layoutOg, LINE_LEADING, OG_FRAME, type OgCard, type OgText, STAGE_GAP, TITLE_GAP, TITLE_LEADING } from "./cards.ts";

export const OG_SIZE = { width: OG_FRAME.width, height: OG_FRAME.height };

// 설치된 패키지에서 읽는다(외부 요청 없음). 생성기는 woff2를 못 읽어 woff와 otf를 쓴다.
const load = (path: string) => readFile(join(/* turbopackIgnore: true */ process.cwd(), "node_modules", path));

async function loadFonts() {
  const [title, body] = await Promise.all([
    load("@fontsource/bagel-fat-one/files/bagel-fat-one-korean-400-normal.woff"),
    load("pretendard/dist/public/static/Pretendard-ExtraBold.otf"),
  ]);
  return [
    { name: "Bagel Fat One", data: title, weight: 400 as const, style: "normal" as const },
    { name: "Pretendard", data: body, weight: 800 as const, style: "normal" as const },
  ];
}

/** 생성기는 한글을 글자마다 끊는다. 줄은 cards.ts가 미리 나누고 여기서는 줄을 바꾸지 않는다. */
const rows = ({ lines }: OgText) =>
  lines.map((line) => (
    <div key={line} style={{ whiteSpace: "nowrap" }}>
      {line}
    </div>
  ));

export async function renderOg(card: OgCard): Promise<ImageResponse> {
  const { top, title, under, stage } = layoutOg(card);
  const { padTop, padBottom, padLeft, padRight, face, siteSize, siteHeight, gap } = OG_FRAME;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: `0 ${padRight}px 0 ${padLeft}px`,
          background: COLORS[card.color],
          color: BASE.ink,
          fontFamily: "Pretendard",
          fontWeight: 800,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", padding: `${padTop}px 0 ${padBottom}px`, justifyContent: "space-between" }}>
          <div style={{ display: "flex", height: siteHeight, alignItems: "center", fontSize: siteSize, whiteSpace: "nowrap" }}>{top}</div>
          <div style={{ display: "flex", flexDirection: "column", margin: `${gap}px 0` }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontFamily: "Bagel Fat One, Pretendard",
                fontWeight: 400,
                fontSize: title.size,
                lineHeight: TITLE_LEADING,
              }}
            >
              {rows(title)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: TITLE_GAP, fontSize: under.size, lineHeight: LINE_LEADING }}>
              {rows(under)}
            </div>
            {stage && (
              <div style={{ display: "flex", flexDirection: "column", marginTop: STAGE_GAP, fontSize: stage.size, lineHeight: LINE_LEADING }}>
                {rows(stage)}
              </div>
            )}
          </div>
          {/* 가운데 글이 사이트 이름 줄 아래의 남은 자리에서 위아래 가운데에 온다. */}
          <div style={{ display: "flex", height: 0 }} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- OG 이미지 생성기 안의 그림 */}
        <img src={faceDataUrl(card.face, face)} width={face} height={face} alt="" />
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
