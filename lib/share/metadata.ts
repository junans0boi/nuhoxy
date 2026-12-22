/** 페이지 메타데이터. 주소는 상대 경로로 쓰고 metadataBase(NEXT_PUBLIC_SITE_URL)가 붙는다. */
import type { Metadata } from "next";
import type { Item, Result } from "../content/types.ts";
import { SITE_NAME } from "../site.ts";

export interface PageMeta {
  /** 이름만. 문서 제목에는 "| 사이트 이름"이 자동으로 붙는다. 비우면 사이트 이름 */
  title?: string;
  description: string;
  /** 이 페이지의 대표 주소. 색인하지 않는 화면은 비운다. */
  path?: string;
  /** 미리보기 이미지의 주소. 비우면 같은 세그먼트의 opengraph-image 파일이 붙는다. */
  image?: string | { url: string; alt: string };
}

/** 이미지 파일의 alt는 한 가지뿐이라, 콘텐츠와 결과 이름은 페이지가 적는다. */
export const itemImage = ({ slug, title }: Pick<Item, "slug" | "title">) => ({ url: `/t/${slug}/opengraph-image`, alt: `${SITE_NAME} ${title}` });
export const resultImage = (item: Pick<Item, "slug" | "title">, { key, title }: Pick<Result, "key" | "title">) => ({
  url: `/t/${item.slug}/r/${key}/opengraph-image`,
  alt: `${SITE_NAME} ${item.title} 결과: ${title}`,
});

/**
 * openGraph는 하위 세그먼트에서 통째로 바뀌므로 페이지마다 여기서 전부 채운다.
 * 상위 세그먼트의 이미지도 지워지므로, 같은 세그먼트에 opengraph-image 파일이 없으면 image를 꼭 준다(tests/metadata.test.ts가 검사).
 */
export function pageMetadata({ title, description, path, image }: PageMeta): Metadata {
  return {
    ...(title && { title }),
    description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      siteName: SITE_NAME,
      locale: "ko_KR",
      type: "website",
      title: title ?? SITE_NAME,
      description,
      ...(path && { url: path }),
      ...(image && { images: [{ ...(typeof image === "string" ? { url: image } : image), width: 1200, height: 630 }] }),
    },
    twitter: { card: "summary_large_image" },
  };
}
