/** OG 이미지를 그린다. opengraph-image 파일에서만 쓰며 빌드 때 실행된다. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { STAMP_TEXT } from "../card/layout.ts";
import type { FitText } from "../card/text.ts";
import { TOPICS } from "../content/topics.ts";
import { BASE } from "../design/colors.ts";
import { SITE_NAME } from "../site.ts";
import { layoutOg, LINE_LEADING, markLines, OG_FRAME, type OgCard, ogText, STAGE_GAP, STAMP, TEXT_WIDTH, TEXT_X, TITLE_GAP, TITLE_LEADING } from "./cards.ts";

export const OG_SIZE = { width: OG_FRAME.width, height: OG_FRAME.height };

// 설치된 패키지에서 읽는다(외부 요청 없음). 생성기는 woff2를 못 읽어 otf를 쓴다. otf에는 모든 글자가 한 파일에 있다.
const load = (name: string) => readFile(join(/* turbopackIgnore: true */ process.cwd(), "node_modules/pretendard/dist/public/static", name));

async function loadFonts() {
  const [black, bold] = await Promise.all([load("Pretendard-Black.otf"), load("Pretendard-ExtraBold.otf")]);
  return [
    { name: "Pretendard", data: black, weight: 900 as const, style: "normal" as const },
    { name: "Pretendard", data: bold, weight: 800 as const, style: "normal" as const },
  ];
}

const HIGHLIGHT = `linear-gradient(to bottom, transparent 56%, ${BASE.hi} 56%, ${BASE.hi} 94%, transparent 94%)`;
const TRACKING = -0.035;

/** 생성기는 한글을 글자마다 끊는다. 줄은 cards.ts가 미리 나누고 여기서는 줄을 바꾸지 않는다. */
const rows = ({ lines }: FitText) =>
  lines.map((line) => (
    <div key={line} style={{ whiteSpace: "nowrap" }}>
      {line}
    </div>
  ));

/** 큰 제목. 형광펜을 그은 조각과 아닌 조각을 한 줄에 이어 놓는다. */
const titleRows = ({ lines, size }: FitText, mark?: string) =>
  markLines(lines, mark).map((pieces, i) => (
    <div key={i} style={{ display: "flex", whiteSpace: "pre" }}>
      {pieces.map(({ text, marked }) => (
        <div key={text} style={{ whiteSpace: "pre", ...(marked && { backgroundImage: HIGHLIGHT, margin: `0 ${-size * 0.05}px`, padding: `0 ${size * 0.05}px` }) }}>
          {text}
        </div>
      ))}
    </div>
  ));

const GRID_STEP = 60;
const grid = [
  ...Array.from({ length: OG_FRAME.width / GRID_STEP }, (_, i) => ({ left: i * GRID_STEP + 40, top: 0, width: 2, height: OG_FRAME.height })),
  ...Array.from({ length: Math.ceil(OG_FRAME.height / GRID_STEP) }, (_, i) => ({ left: 0, top: i * GRID_STEP + 30, width: OG_FRAME.width, height: 2 })),
];

export async function renderOg(card: OgCard): Promise<ImageResponse> {
  const { title, under, stage, stampRow, height } = layoutOg(card);
  const { desk, tab, sheet, content } = OG_FRAME;
  const topic = card.topic && TOPICS[card.topic];
  const top = content.top + (content.bottom - content.top - height) / 2;
  const black = { fontWeight: 900, letterSpacing: `${TRACKING}em` };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: topic?.tint ?? BASE.desk, color: BASE.ink, fontFamily: "Pretendard", fontWeight: 800, letterSpacing: "-0.02em" }}>
        {grid.map((line, i) => (
          <div key={i} style={{ position: "absolute", ...line, background: `${BASE.ink}0F` }} />
        ))}
        <div style={{ position: "absolute", left: desk.x, right: desk.x, top: desk.y, height: desk.height, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* 글자 로고(components/Wordmark.tsx) */}
          <div style={{ display: "flex", alignItems: "baseline", fontSize: desk.logo, lineHeight: 1.2, ...black }}>
            <div>{SITE_NAME.slice(0, 1)}</div>
            <div style={{ backgroundImage: HIGHLIGHT }}>{SITE_NAME.slice(1)}</div>
            <div style={{ fontSize: desk.logo * 0.8, marginLeft: desk.logo * 0.1 }}>?</div>
          </div>
          {card.caseNo && <div style={{ fontSize: desk.caseNo, color: BASE.muted }}>{card.caseNo}</div>}
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, width: OG_FRAME.width, height: OG_FRAME.height, display: "flex", transform: `rotate(${sheet.rotate}deg)` }}>
          <div style={{ position: "absolute", left: sheet.x, top: sheet.y, width: sheet.width, height: sheet.height, background: BASE.paper, borderRadius: card.tab ? "0 30px 0 0" : "30px 30px 0 0" }} />
          {card.tab && (
            <div
              style={{
                position: "absolute",
                left: sheet.x,
                top: sheet.y - tab.height,
                height: tab.height + 2,
                display: "flex",
                alignItems: "flex-end",
                padding: `0 ${tab.padX}px`,
                background: BASE.paper,
                borderRadius: "22px 22px 0 0",
                fontSize: tab.size,
                lineHeight: 1.3,
                color: topic?.ink,
              }}
            >
              {ogText(card.tab)}
            </div>
          )}
          <div style={{ position: "absolute", left: TEXT_X, top, width: TEXT_WIDTH, display: "flex", flexDirection: "column" }}>
            {card.stamp && (
              <div style={{ height: stampRow, display: "flex" }}>
                <div style={{ position: "absolute", right: 0, top: stampRow ? 0 : 16, width: STAMP.width, height: STAMP.height, display: "flex", padding: 4, border: `4px solid ${BASE.spicy}`, borderRadius: 14, transform: `rotate(${STAMP.rotate}deg)` }}>
                  <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", border: `3px solid ${BASE.spicy}`, borderRadius: 8, fontSize: STAMP.size, color: BASE.spicy, ...black }}>{STAMP_TEXT}</div>
                </div>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", fontSize: title.size, lineHeight: TITLE_LEADING, ...black }}>{titleRows(title, card.mark)}</div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: TITLE_GAP, fontSize: under.size, lineHeight: LINE_LEADING, color: card.kind === "charge" ? BASE.muted : BASE.ink }}>{rows(under)}</div>
            {stage && <div style={{ display: "flex", flexDirection: "column", marginTop: STAGE_GAP, fontSize: stage.size, lineHeight: LINE_LEADING, color: BASE.muted }}>{rows(stage)}</div>}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
