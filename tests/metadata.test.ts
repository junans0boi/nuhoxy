import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pageMetadata } from "../lib/share/metadata.ts";

test("image를 준 때만 openGraph.images를 넣는다", () => {
  const images = (image?: string) => pageMetadata({ description: "설명", image }).openGraph?.images;
  assert.equal(images(), undefined);
  assert.deepEqual(images("/tree/opengraph-image"), [{ url: "/tree/opengraph-image", width: 1200, height: 630 }]);
});

// 파일이 있는데 image를 주면 파일이 가려지고, 파일도 image도 없으면 미리보기 이미지가 사라진다.
test("페이지마다 미리보기 이미지는 opengraph-image 파일과 image 중 정확히 하나다", () => {
  const pages = readdirSync("app", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith("page.tsx"));
  let checked = 0;
  for (const page of pages) {
    const source = readFileSync(path.join("app", page), "utf8");
    if (!source.includes("pageMetadata(")) continue;
    const hasFile = existsSync(path.join("app", path.dirname(page), "opengraph-image.tsx"));
    assert.equal(/\bimage: "/.test(source), !hasFile, page);
    checked++;
  }
  assert.ok(checked >= 10, String(checked));
});

test("개인 주소는 canonical과 og:url을 넣지 않는다", () => {
  const meta = pageMetadata({ title: "내 트리", description: "설명" });
  assert.equal(meta.alternates, undefined);
  assert.equal((meta.openGraph as { url?: string }).url, undefined);
});
