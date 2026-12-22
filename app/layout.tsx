import type { Metadata, Viewport } from "next";
import { PageViewTracker } from "@/components/PageViewTracker";
import { BASE, cssVariables } from "@/lib/design/colors";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "@fontsource/bagel-fat-one/index.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  ...pageMetadata({ description: SITE_DESCRIPTION }),
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
};

export const viewport: Viewport = { themeColor: BASE.paper };

/** 머리막대와 푸터는 화면마다 다르다(문항 화면에는 없다). 각 페이지가 SiteFrame이나 자기 틀을 쓴다. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" style={cssVariables()}>
      <body>
        {children}
        <PageViewTracker />
      </body>
    </html>
  );
}
