/** OG 이미지를 그린다. opengraph-image 파일에서만 쓰며 빌드 때 실행된다. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_HOST, SITE_NAME } from "../site.ts";
import { type OgCard, ogText } from "./cards.ts";

export const OG_SIZE = { width: 1200, height: 630 };

// 설치된 pretendard 패키지에서 읽는다(외부 요청 없음).
const FONT_DIR = join(process.cwd(), "node_modules/pretendard/dist/public/static");

async function loadFonts() {
  const [bold, extraBold] = await Promise.all(
    ["Bold", "ExtraBold"].map((name) => readFile(join(/* turbopackIgnore: true */ FONT_DIR, `Pretendard-${name}.otf`))),
  );
  return [
    { name: "Pretendard", data: bold, weight: 700 as const, style: "normal" as const },
    { name: "Pretendard", data: extraBold, weight: 800 as const, style: "normal" as const },
  ];
}

/** 아래로 갈수록 넓어지는 장식 트리 */
function TreeArt({ color }: { color: string }) {
  const ornaments = ["#FF3B5C", "#FFD166", "#F5F5F5", "#7DD3FC"];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 64 }}>
      {[1, 2, 3, 4, 5].map((count, row) => (
        <div key={count} style={{ display: "flex" }}>
          {Array.from({ length: count }, (_, i) => (
            <div
              key={i}
              style={{
                width: 52,
                height: 52,
                margin: 4,
                borderRadius: 26,
                background: (row + i) % 3 === 1 ? ornaments[(row + i) % ornaments.length] : color,
              }}
            />
          ))}
        </div>
      ))}
      <div style={{ width: 44, height: 52, marginTop: 4, background: "#8B5A2B" }} />
    </div>
  );
}

/** 긴 제목은 글자를 줄여 세 줄 안에 담는다. */
const titleSize = (title: string, narrow: boolean) => {
  const length = Array.from(title).length;
  if (length <= 9) return narrow ? 76 : 112;
  if (length <= 16) return narrow ? 68 : 92;
  return narrow ? 60 : 76;
};

export async function renderOg(card: OgCard): Promise<ImageResponse> {
  const title = ogText(card.title);
  const narrow = card.art !== undefined;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "48px 64px",
          background: "#0D0D0D",
          border: `14px solid ${card.color}`,
          color: "#F5F5F5",
          fontFamily: "Pretendard",
          textAlign: "center",
          wordBreak: "keep-all",
        }}
      >
        <div style={{ display: "flex", justifyContent: "center", fontSize: 34, fontWeight: 700, color: "#A3A3A3" }}>
          {ogText(card.eyebrow)}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}>
          {card.art === "tree" && <TreeArt color={card.color} />}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: narrow ? 640 : 1040 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                fontSize: titleSize(title, narrow),
                fontWeight: 800,
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: 28,
                fontSize: 40,
                fontWeight: 700,
                lineHeight: 1.35,
                color: card.color,
              }}
            >
              {ogText(card.line)}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 32, fontWeight: 800 }}>
          <div style={{ display: "flex" }}>{SITE_NAME}</div>
          <div style={{ display: "flex", marginLeft: 20, fontWeight: 700, color: "#A3A3A3" }}>{ogText(SITE_HOST)}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
