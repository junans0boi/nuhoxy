import assert from "node:assert/strict";
import { test } from "node:test";
import { pageMetadata } from "../lib/share/metadata.ts";

test("openGraph를 정의하는 페이지에도 미리보기 이미지가 남는다", () => {
  const images = (image?: string) => pageMetadata({ description: "설명", image }).openGraph?.images;
  assert.deepEqual(images(), [{ url: "/opengraph-image", width: 1200, height: 630 }]);
  assert.deepEqual(images("/tree/opengraph-image"), [{ url: "/tree/opengraph-image", width: 1200, height: 630 }]);
});

test("개인 주소는 canonical과 og:url을 넣지 않는다", () => {
  const meta = pageMetadata({ title: "내 트리", description: "설명" });
  assert.equal(meta.alternates, undefined);
  assert.equal((meta.openGraph as { url?: string }).url, undefined);
});
