/** OG 이미지를 그린다. opengraph-image 파일에서만 쓰며 빌드 때 실행된다. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { EMOJI_TILE_MIX, isHexColor, mixWithWhite, RESULT_CARD_MIX } from "../color.ts";
import { SITE_HOST, SITE_NAME } from "../site.ts";
import { OG_COLORS, type OgCard, ogText } from "./cards.ts";
import { emojiSrc } from "./emoji.ts";

export const OG_SIZE = { width: 1200, height: 630 };

// 설치된 pretendard 패키지에서 읽는다(외부 요청 없음).
const FONT_DIR = join(process.cwd(), "node_modules/pretendard/dist/public/static");
const WEIGHTS = { SemiBold: 600, Bold: 700, ExtraBold: 800 } as const;

async function loadFonts() {
  return Promise.all(
    Object.entries(WEIGHTS).map(async ([name, weight]) => ({
      name: "Pretendard",
      data: await readFile(join(/* turbopackIgnore: true */ FONT_DIR, `Pretendard-${name}.otf`)),
      weight,
      style: "normal" as const,
    })),
  );
}

/** 흰 둥근 칸. 저장 카드의 이모지 칸과 같은 비율(둥근 정도 = 너비의 27%) */
const PANEL = 232;
const panelStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexWrap: "wrap",
  width: PANEL,
  height: PANEL,
  flexShrink: 0,
  marginRight: 64,
  borderRadius: 62,
  background: "#FFFFFF",
} as const;

function EmojiPanel({ src }: { src: string }) {
  return (
    <div style={panelStyle}>
      {/* eslint-disable-next-line @next/next/no-img-element -- OG 이미지 생성기 안의 그림 */}
      <img src={src} width={124} height={124} alt="" />
    </div>
  );
}

/** 홈: 흰 판 위에 이모지 칸(콘텐츠 색 16%) 2×2 */
function TilesPanel({ tiles }: { tiles: { src: string; color: string }[] }) {
  return (
    <div style={{ ...panelStyle, padding: 22, alignContent: "center" }}>
      {tiles.map((tile, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 84,
            height: 84,
            margin: 5,
            borderRadius: 23,
            background: isHexColor(tile.color) ? mixWithWhite(tile.color, EMOJI_TILE_MIX) : OG_COLORS.fallback,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- OG 이미지 생성기 안의 그림 */}
          <img src={tile.src} width={46} height={46} alt="" />
        </div>
      ))}
    </div>
  );
}

/** 트리: 흰 판 위에 차분한 초록 점으로 쌓은 트리와 장식 몇 개 */
function TreePanel() {
  const leaf = "#5DAE7B";
  const ornaments = ["#D9726B", "#D8A94C", "#7A9CC6"];
  return (
    <div style={{ ...panelStyle, flexDirection: "column", flexWrap: "nowrap" }}>
      {[1, 2, 3, 4, 5].map((count, row) => (
        <div key={count} style={{ display: "flex" }}>
          {Array.from({ length: count }, (_, i) => {
            const ornament = row > 0 && (row * 2 + i) % 4 === 1;
            return (
              <div
                key={i}
                style={{
                  width: 26,
                  height: 26,
                  margin: 3,
                  borderRadius: 13,
                  background: ornament ? ornaments[(row + i) % ornaments.length] : leaf,
                }}
              />
            );
          })}
        </div>
      ))}
      <div style={{ width: 22, height: 22, marginTop: 3, borderRadius: 4, background: "#A07D5F" }} />
    </div>
  );
}

/** 긴 제목은 글자를 줄여 세 줄 안에 담는다. */
const titleSize = (title: string, wide: boolean) => {
  const length = Array.from(title).length;
  if (length <= 9) return wide ? 104 : 88;
  if (length <= 16) return wide ? 84 : 72;
  return wide ? 70 : 60;
};

export async function renderOg(card: OgCard): Promise<ImageResponse> {
  const title = ogText(card.title);
  const emoji = await emojiSrc(card.emoji);
  const tiles = (
    await Promise.all((card.tiles ?? []).map(async (tile) => ({ src: await emojiSrc(tile.emoji), color: tile.color })))
  ).filter((tile): tile is { src: string; color: string } => tile.src !== null);

  const visual =
    card.art === "tree" ? (
      <TreePanel />
    ) : tiles.length > 0 ? (
      <TilesPanel tiles={tiles} />
    ) : emoji ? (
      <EmojiPanel src={emoji} />
    ) : null;
  // 그림이 없으면 글을 가운데에 둔다.
  const align = visual ? "flex-start" : "center";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          // 아래 여백에 로고 줄 높이(약 44px)를 더해 가운데 글이 이미지 한가운데 오게 한다.
          padding: "56px 80px 100px",
          background: isHexColor(card.color) ? mixWithWhite(card.color, RESULT_CARD_MIX) : OG_COLORS.fallback,
          color: OG_COLORS.text,
          fontFamily: "Pretendard",
          wordBreak: "keep-all",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 800, letterSpacing: "-0.04em" }}>{SITE_NAME}</div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: OG_COLORS.muted }}>{ogText(SITE_HOST)}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: visual ? "flex-start" : "center" }}>
          {visual}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: align,
              textAlign: visual ? "left" : "center",
              ...(visual ? { flex: 1 } : { maxWidth: 1000 }),
            }}
          >
            <div style={{ display: "flex", fontSize: 32, fontWeight: 600, lineHeight: 1.3, color: OG_COLORS.muted }}>
              {ogText(card.eyebrow)}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 14,
                fontSize: titleSize(title, !visual),
                fontWeight: 800,
                lineHeight: 1.25,
                letterSpacing: "-0.03em",
                textWrap: "balance",
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 36, fontWeight: 700, lineHeight: 1.4 }}>
              {ogText(card.line)}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
