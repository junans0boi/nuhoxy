/**
 * 홈 맨 위 알림판. 맨 앞은 늘 가장 최근에 열린 편이고(저절로 채운다), 그 뒤를 아래 목록이 적은 순서대로 잇는다.
 * 4.5초마다 넘어간다. 칸마다의 뜻은 lib/home/banners.ts에 있다.
 *
 * 고치는 법
 * - 새 포스터: 아래 목록의 넣을 자리에 하나 더 적는다. id는 집계(npm run stats)에 이름으로 남으니 바꾸지 않는다.
 * - 기간: from, to에 한국 날짜를 적는다. 홈은 매일 18:05에 다시 만들어지므로 그때 넣고 빠진다.
 * - 아직 열리지 않은 편이나 지금 보이지 않는 편을 가리키는 포스터는 저절로 빠진다.
 * 고친 뒤 `npm run content:check`가 없는 주소, 길이, 날짜, 주제를 잡는다.
 */
import type { BannerEntry } from "../lib/home/banners.ts";

export const BANNERS: readonly BannerEntry[] = [
  {
    id: "spicy",
    tag: "새로 나옴",
    title: "매운맛\n나왔다",
    mark: "매운맛",
    sub: "읽씹, 눈치력 결과에서 한 번 더 눌러 봐",
    cta: "테스트 시작",
    topic: "chat",
    href: "/t/read-ignore",
  },
  {
    id: "versus",
    tag: "대결 카드",
    title: "친구랑\n대결 한 판",
    mark: "대결 한 판",
    sub: "결과 링크 보내면 둘이 한 장에 붙어",
    cta: "테스트 시작",
    topic: "friend",
    href: "/t/noonchi",
  },
  // 가장 먼저 열릴 편의 제목과 날짜로 채운다. 열릴 편이 없으면 빠진다.
  { id: "upcoming", upcoming: true, tag: "곧 열려요", cta: "날짜 보기", href: "/#upcoming" },
  {
    id: "suggest",
    tag: "의견 받아요",
    title: "이런 테스트\n만들어 줘",
    mark: "이런 테스트",
    sub: "적어 주면 진짜 만든다",
    cta: "의견 보내기",
    topic: "meme",
    href: "/feedback",
  },
  {
    id: "fortune",
    tag: "1월 10일까지",
    title: "2027\n신년운세",
    mark: "신년운세",
    sub: "생일만 넣으면 내년이 한 줄씩 나와",
    cta: "운세 보기",
    topic: "luck",
    href: "/t/fortune-2027",
    to: "2027-01-10",
  },
];
