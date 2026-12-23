/**
 * 홈 맨 위 알림판. 적은 순서대로 4.5초마다 넘어간다. 칸마다의 뜻은 lib/home/banners.ts에 있다.
 *
 * 고치는 법
 * - 새 포스터: 아래 목록의 넣을 자리에 하나 더 적는다. id는 집계(npm run stats)에 이름으로 남으니 바꾸지 않는다.
 * - 기간: from, to에 한국 날짜를 적는다. 홈은 매일 18:05에 다시 만들어지므로 그때 넣고 빠진다.
 * - 아직 열리지 않은 편이나 지금 보이지 않는 편을 가리키는 포스터는 저절로 빠진다.
 * 고친 뒤 `npm run content:check`가 없는 주소, 길이, 날짜, 얼굴을 잡는다.
 */
import type { BannerEntry } from "../lib/home/banners.ts";

export const BANNERS: readonly BannerEntry[] = [
  {
    id: "spicy",
    tag: "새로 나옴",
    title: "매운맛\n나왔다",
    sub: "읽씹, 눈치력 결과에서 한 번 더 눌러 봐",
    color: "red",
    faces: [
      { shape: "drop", color: "yellow", eyes: "cross", mouth: "teeth", extras: ["sweat"] },
      { shape: "blob", color: "blue", eyes: "side", mouth: "flat", extras: ["phone", "sweat"] },
    ],
    href: "/t/read-ignore",
  },
  {
    id: "versus",
    tag: "대결 카드",
    title: "친구랑\n대결 한 판",
    sub: "결과 링크 보내면 둘이 한 장에 붙어",
    color: "sky",
    faces: [
      { shape: "blob", color: "yellow", eyes: "glare", mouth: "smirk", extras: ["brow"] },
      { shape: "egg", color: "pink", eyes: "side", mouth: "oh", extras: ["blush"] },
    ],
    href: "/t/noonchi",
  },
  // 가장 먼저 열릴 편의 제목과 날짜로 채운다. 열릴 편이 없으면 빠진다.
  { id: "upcoming", upcoming: true, tag: "공개 예정", href: "/#upcoming" },
  {
    id: "suggest",
    tag: "의견 받아요",
    title: "이런 테스트\n만들어 줘",
    sub: "해 보고 싶은 거 적어 줘. 진짜 만든다",
    color: "green",
    faces: [
      { shape: "cloud", color: "white", eyes: "happy", mouth: "laugh", extras: ["sprout"] },
      { shape: "star", color: "yellow", eyes: "wide", mouth: "oh" },
    ],
    href: "/feedback",
  },
  {
    id: "fortune",
    tag: "1월 10일까지",
    title: "2027\n신년운세",
    sub: "생일만 넣으면 내년이 한 줄씩 나와",
    color: "purple",
    faces: [{ shape: "star", color: "yellow", eyes: "shut", mouth: "smile", extras: ["crown", "blush"] }],
    href: "/t/fortune-2027",
    to: "2027-01-10",
  },
];
