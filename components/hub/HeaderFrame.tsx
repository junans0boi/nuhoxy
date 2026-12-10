"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** 문항 화면(…/play)은 자기 막대가 있으므로 사이트 머리막대를 숨긴다(SiteFooter와 같은 규칙). */
export function HeaderFrame({ children }: { children: ReactNode }) {
  if (usePathname().endsWith("/play")) return null;
  return children;
}
