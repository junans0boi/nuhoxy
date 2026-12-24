import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { BANNERS } from "../content/banners.ts";
import { isUpcoming } from "../lib/home/banners.ts";

const drawings = readFileSync("components/case/Evidence.tsx", "utf8");
const drawn = (name: string) => new RegExp(`^  "?${name}"?: \\(`, "m").test(drawings);

test("모든 편과 알림판에 증거물 그림이 있다", () => {
  for (const file of readdirSync("content/items")) assert.ok(drawn(file.replace(/\.ts$/, "")), file);
  // 신년운세 알림은 그 편의 그림을 쓴다.
  for (const banner of BANNERS) if (!isUpcoming(banner) && banner.id !== "fortune") assert.ok(drawn(banner.id), banner.id);
});
