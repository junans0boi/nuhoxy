# 디자인 기반 (차분한 디자인, 이슈 #39)

흰 바탕, 검은 글자, 회색 선. 강조색과 오락 장치는 없고 재미는 문구와 결과 내용에서 나온다.
색은 이모지 칸과 결과 카드 바탕에만 옅게 쓴다. PC(1024px 이상)와 모바일이 같은 톤이다.
기준 시안은 `e-calm.html`(저장소 밖 로컬 목업)이다. 시안의 "목업 확인용" 버튼과 토스트는 구현하지 않는다.

## 토큰 (`app/globals.css`)

| Tailwind 이름 | 값 | 쓰는 곳 |
| --- | --- | --- |
| `bg` | #FFFFFF | 바탕, 주 버튼 글자 |
| `surface` | #F5F5F3 | 보조 면: 마우스 올림, 패널, 사실 칸 |
| `text-primary` | #18181B | 글자, 주 버튼 바탕, 고른 상태 |
| `text-muted` | #5E5E66 | 보조 글자(흰 바탕 6.4:1, 결과 카드 바탕에서도 4.5:1 이상) |
| `border` | #E7E7E4 | 선 |
| `border-strong` | #CFCFCA | 진한 선: 마우스 올림, 강조 테두리(장식용) |
| `field-border` | #86868C | 입력 칸 테두리(3:1 이상) |
| `danger` | #D0243A | 오류·위험 글자 |
| `primary-hover` | #2E2E33 | 주 버튼 마우스 올림 |
| `kakao`, `kakao-hover`, `kakao-text` | #FEE500, #F4DC00, #191600 | 카카오톡 공유 버튼 |

예: `bg-surface`, `text-text-muted`, `border-border-strong`.

- 강조 글자는 색이 아니라 `text-text-primary`와 굵기(`font-bold`, `font-extrabold`)로 한다.
- 콘텐츠·결과 색을 글자색으로 쓰지 않는다. 흰 바탕에서 대비가 모자란다.
- 키보드 포커스는 전역 `:focus-visible`(2px 검은 윤곽, 3px 간격)이 그린다. 따로 지우지 않는다.
- 글꼴은 Pretendard 하나. 자릿수가 바뀌는 숫자(진행 수, 글자 수, 비율)에는 `tabular-nums`.
- 터치 영역은 44px 이상(`min-h-11`), 버튼은 50px.
- `tests/contrast.test.ts`가 토큰·콘텐츠 색의 대비를 검사한다. 토큰이나 콘텐츠 색을 바꾸면 이 테스트가 기준이다.

## 버튼·입력 칸 (`components/ui.ts`)

서버·클라이언트 컴포넌트 어디서나 가져다 쓴다. `"use client"`가 없다.

```tsx
import { buttonClass, FIELD, KAKAO_BUTTON, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui";

<button className={PRIMARY_BUTTON}>이미지 저장</button>          // 검은 바탕, 흰 글자. 화면에 하나
<Link href="/t/love" className={SECONDARY_BUTTON}>다시 하기</Link> // 흰 바탕 + 선
<button className={KAKAO_BUTTON}>카카오톡 공유</button>            // D26: 앱 등록 전에는 넣지 않는다
<div className="grid grid-cols-2 gap-2">
  <button className={buttonClass("secondary", { block: false })}>링크 복사</button>
</div>
<Link className={buttonClass("primary", { size: "lg" })} href="…">나도 해 보기</Link> // 58px, 17px
<input className={FIELD} />
```

- 모두 높이 50px, 둥근 12px, 굵기 700. 마우스를 올리면 주 버튼은 #2E2E33, 보조는 보조 면, 카카오는 #F4DC00.
- 기본은 가로를 꽉 채운다(`w-full`). 나란히 놓을 때는 `buttonClass(종류, { block: false })`.
- 이미 `inline-flex`라서 `flex`, `block`, `text-center`를 덧붙이지 않는다(겹치면 어느 쪽이 이길지 모른다).
  바깥 여백(`mt-4` 등)만 덧붙인다.
- `FIELD`는 굵은 `label` 안에 있어도 보통 굵기다. 트리 화면은 `components/tree/ui.tsx`의 `INPUT`(`mt-2` + FIELD).

## 색 섞기 (`lib/color.ts`)

```ts
import { EMOJI_TILE_MIX, mixWithWhite, RESULT_CARD_MIX } from "@/lib/color"; // lib 안에서는 "../color.ts"

mixWithWhite("#4DB8F5", EMOJI_TILE_MIX);  // 이모지 칸 바탕(16%) → "#E3F4FD"
mixWithWhite(result.color, RESULT_CARD_MIX); // 결과 카드 바탕(22%)
```

- CSS `color-mix(in srgb, 색 비율, #fff)`와 같은 값을 `#RRGGBB`로 돌려준다. 캔버스 카드와 OG 이미지는
  `color-mix`를 믿을 수 없으므로 화면·캔버스·OG 모두 이 함수를 쓴다.
- 함께 있는 것: `isHexColor(value)`, `luminance(hex)`, `contrastRatio(a, b)`.
- 콘텐츠 색은 `content/`의 값을 쓴다. 노랑·하늘·연두처럼 밝은 색은 16%로 섞으면 흰 바탕과 구분되지 않아
  조금 진하게 바꿨다(테스트가 막는다). Notion에서 새 색을 넣을 때도 같다.

## 이모지 칸 (`components/EmojiTile.tsx`)

```tsx
import { EmojiTile } from "@/components/EmojiTile";

<EmojiTile emoji={item.emoji} color={item.color} />          // 52px, 둥근 14px, 이모지 27px
<EmojiTile emoji={result.emoji} color={result.color} size={40} />
```

- 바탕은 콘텐츠 색 16%. 색이 없거나 형식이 틀리면 보조 면.
- 장식이라 `aria-hidden`이다. 뜻이 있으면 옆에 글로 적는다.

## 움직임 (`app/globals.css`)

| 클래스 | 움직임 | 쓰는 곳 |
| --- | --- | --- |
| `animate-fade` | 0.18초 페이드 | 화면 전환 |
| `animate-fade-fast` | 0.14초 페이드 | 문항·상세 패널 내용이 바뀔 때 |
| `animate-lift` | 0.32초, 8px 아래에서 떠오르며 나타남 | 결과 카드(결과·운세·밸런스게임에 적용됨) |

- 내용이 바뀔 때 다시 재생하려면 그 요소의 React `key`를 바꾼다(예: 문항 번호).
- 색 전환은 `transition-colors duration-[120ms]`(목업과 같다).
- `prefers-reduced-motion: reduce`이면 모든 애니메이션과 전환이 꺼진다. 움직임이 없어도 뜻이 전해지게 만든다.

## 아직 옛 디자인인 곳 (2단계 몫)

- 저장 카드(`lib/card/`)와 OG 이미지(`lib/og/`)는 아직 어두운 바탕에 결과 색 글자다.
  흰 바탕으로 바꿀 때 `mixWithWhite(color, RESULT_CARD_MIX)`를 바탕으로 쓰고,
  `tests/contrast.test.ts`의 "어두운 저장 카드" 검사를 새 기준으로 바꾼다.
- 화면 배치는 그대로다. PC에서도 모바일 한 단을 가운데 둔 모양이다.
