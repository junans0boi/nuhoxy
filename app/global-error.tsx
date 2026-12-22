"use client";

import { cssVariables } from "@/lib/design/colors";
import ErrorPage from "./error";
import "./globals.css";

/** 공통 틀(layout)까지 멈췄을 때. layout을 대신하므로 html과 body를 직접 그린다. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ko" style={cssVariables()}>
      <body>
        <title>화면이 멈췄어요</title>
        <ErrorPage retry={retry} />
      </body>
    </html>
  );
}
