import assert from "node:assert/strict";
import { test } from "node:test";
import { BANNERS } from "../content/banners.ts";
import { itemFiles } from "../lib/content/files.ts";
import { EVIDENCE_KEYS, evidenceMarkup } from "../lib/design/evidence.ts";
import { GLYPHS } from "../lib/design/evidence-glyphs.ts";
import { evidenceImage } from "../lib/design/evidence-image.ts";
import { isUpcoming } from "../lib/home/banners.ts";

test("모든 편과 알림판에 증거물 그림이 있다", () => {
  for (const file of itemFiles()) {
    const slug = /([a-z0-9-]+)\.ts$/.exec(String(file))![1];
    assert.ok(EVIDENCE_KEYS.includes(slug), slug);
  }
  // 신년운세 알림은 그 편의 그림을 쓴다.
  for (const banner of BANNERS) if (!isUpcoming(banner) && banner.id !== "fortune") assert.ok(EVIDENCE_KEYS.includes(banner.id), banner.id);
});

test("그림 속 글자는 모두 외곽선이 있다. 없으면 npm run evidence:glyphs", () => {
  for (const key of [...EVIDENCE_KEYS, ""]) {
    evidenceMarkup(key, (_x, _y, _size, text) => {
      for (const char of text) assert.ok(Object.hasOwn(GLYPHS, char), `${key}: ${char}`);
      return "";
    });
    const svg = decodeURIComponent(evidenceImage(key, 300));
    assert.ok(!svg.includes("<text") && !svg.includes("undefined") && !svg.includes("var("), key);
  }
});
