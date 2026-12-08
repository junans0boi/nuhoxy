/** 페이지 메타데이터(A8). 주소는 상대 경로로 쓰고 metadataBase(NEXT_PUBLIC_SITE_URL)가 붙는다. */
import type { Metadata } from "next";
import { SITE_NAME } from "../site.ts";

export interface PageMeta {
  /** 이름만. 문서 제목에는 "| 너혹시"가 자동으로 붙는다. 비우면 사이트 이름 */
  title?: string;
  description: string;
  /** 이 페이지의 대표 주소. 색인하지 않는 개인 주소는 비운다. */
  path?: string;
  /** 세그먼트에 opengraph-image 파일이 없을 때 쓸 미리보기 이미지 주소 */
  image?: string;
}

/**
 * openGraph는 하위 세그먼트에서 통째로 바뀌므로 페이지마다 여기서 전부 채운다.
 * 같은 세그먼트에 opengraph-image 파일이 있으면 그 파일이 image보다 우선한다.
 * 없으면 상위 파일의 이미지도 함께 지워지므로 image로 다시 지정한다.
 */
export function pageMetadata({ title, description, path, image = "/opengraph-image" }: PageMeta): Metadata {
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
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
