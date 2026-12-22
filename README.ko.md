<div align="center">

[English](README.md) · **한국어**

<img src="docs/readme/hero.svg" alt="너 혹시…? — 너혹시(nuhoxy)" width="100%">

<br>

[![Next.js 16](https://img.shields.io/badge/Next.js-16-0D0D0D?style=flat-square&logo=nextdotjs&logoColor=C8FF00)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-0D0D0D?style=flat-square&logo=react&logoColor=C8FF00)](https://react.dev)
[![Node ≥ 22.13](https://img.shields.io/badge/node-%E2%89%A5%2022.13-0D0D0D?style=flat-square&logo=nodedotjs&logoColor=C8FF00)](https://nodejs.org)
[![DB: 파일 하나](https://img.shields.io/badge/database-node%3Asqlite%20(%ED%8C%8C%EC%9D%BC%20%ED%95%98%EB%82%98)-0D0D0D?style=flat-square&logo=sqlite&logoColor=C8FF00)](https://nodejs.org/api/sqlite.html)
[![tests: node --test](https://img.shields.io/badge/tests-node%20----test-0D0D0D?style=flat-square&logo=checkmarx&logoColor=C8FF00)](tests/)
[![쿠키: 0](https://img.shields.io/badge/%EC%BF%A0%ED%82%A4-0-C8FF00?style=flat-square)](#-개인정보는-각주가-아니라-기능이다)
[![로그인: 안 함](https://img.shields.io/badge/%EB%A1%9C%EA%B7%B8%EC%9D%B8-%EC%95%88%20%ED%95%A8-C8FF00?style=flat-square)](#-개인정보는-각주가-아니라-기능이다)

**“너 혹시 ○○ 아니야?”로 시작하는 테스트와 시즌 콘텐츠를 모은 모바일 웹 장난감 상자.**<br>
가입 없음. 쿠키 없음. 블록체인 없음. 당신과 폰, 그리고 묘하게 정확한 결과 카드 한 장.

</div>

---

> [!NOTE]
> 여기서 “진단”이라는 말이 나오면 전부 “느낌”이라는 뜻입니다. 결과는 재미용이며 심리 검사가 아닙니다.

## 목차

- [세 줄 요약](#세-줄-요약)
- [메뉴판](#-메뉴판)
- [오픈 일정](#-오픈-일정)
- [영수증](#-영수증)
- [개인정보는 각주가 아니라 기능이다](#-개인정보는-각주가-아니라-기능이다)
- [배선도](#-배선도)
- [바로 실행](#-바로-실행)
- [테스트 하나 추가하기 (~40줄)](#-테스트-하나-추가하기-40줄)
- [환경변수](#-환경변수)
- [저장소 지도](#-저장소-지도)
- [1인 운영 도구](#-1인-운영-도구)
- [디자인 규칙](#-디자인-규칙)
- [아무도 안 물어본 FAQ](#-아무도-안-물어본-faq)
- [안 만드는 것](#-안-만드는-것)
- [문서](#-문서)

## 세 줄 요약

```text
너혹시 = 유형 테스트 + 크리스마스 트리 편지 + 2027 신년운세 + 소수파 밸런스게임
       - 회원가입 - 쿠키 - 외부 분석 도구 - 서버에 닿는 당신의 생년월일
       + SQLite 파일 하나
```

모든 테스트는 **“너 혹시…?”**로 시작합니다. 친구를 의심하는 가장 한국적인 화법이죠.
10~15문항을 톡톡 누르면 결과가 나오고, 1080×1920 스토리 카드로 저장해서 단톡방에 던지면 싸움이 시작됩니다.

## 🍱 메뉴판

| 경로 | 내용 | 서버 저장 |
| --- | --- | --- |
| `/` | 허브: 시즌 배너, 카테고리 필터, 검색 | 없음 |
| `/tree` | 🎄 **크리스마스 트리 편지.** 친구들이 내 트리에 편지를 걸고, **12/25 00:00(KST)**에 주인만 열어 봅니다. **2027-01-31**에 전부 자폭. | 닉네임·편지·키 *해시* |
| `/t/dopamine` | ⚡ 너 혹시 도파민 중독이야? (12문항) | 없음(브라우저에서 계산) |
| `/t/psycho` | 🧊 너 혹시 사이코패스 아니야? (15문항) | 없음 |
| `/t/quit` | 💼 너 혹시 1년 안에 퇴사할 상이야? (12문항) | 없음 |
| `/t/love` | 💘 너 혹시 연애할 때 이런 사람이었어? (12문항) | 없음 |
| `/t/meme` | 🪪 너 혹시 어떤 직장인 밈이야? (10문항) | 없음 |
| `/t/minority` | ⚖️ 소수파 밸런스게임: 남들이 덜 고른 쪽을 고를 수 있을까? | 투표 |
| `/fortune` | 🔮 2027 신년운세. 생년월일은 **브라우저 밖으로 한 발짝도 안 나갑니다**. | 없음 |

결과 주소는 `/r/[slug]/[result]`라서, 공유 링크를 누르면 1번 문항이 아니라 *내 결과*가 열립니다.
뒤에 `?f=<결과 키>`를 붙이면 친구에게 “나는 X 나왔대, 너는?” 비교 화면이 뜹니다.
링크 미리보기(OG) 이미지는 빌드 때 미리 그려 둬서, 단톡방이 서버 깨어나길 기다릴 일이 없습니다.

## 📅 오픈 일정

콘텐츠는 정해진 날짜에 열리고, 그 일정은 딱 한 곳 [`lib/launch.ts`](lib/launch.ts)에 있습니다.
오픈 전 주소는 그냥 404입니다. 숨김도 “준비 중”도 아니고, *존재하지 않음*.

```mermaid
gantt
    title 너혹시 출시 열차 (KST)
    dateFormat YYYY-MM-DD
    axisFormat %m/%d
    section 🎄 트리
    트리 오픈                  :milestone, 2026-12-19, 0d
    편지 공개                  :milestone, 2026-12-25, 0d
    트리 자폭                  :crit, milestone, 2027-01-31, 0d
    section 1차
    신년운세 · 도파민          :2027-01-09, 30d
    section 2차
    사이코패스 · 퇴사 · 연애   :2027-01-16, 30d
    section 3차
    직장인 밈 · 밸런스게임     :2027-02-06, 30d
```

> [!IMPORTANT]
> 페이지는 정적 생성이라 “열렸나?”는 **빌드한 시각**으로 판정합니다.
> 오픈일 0시(KST)가 지난 뒤 다시 빌드하지 않으면 문은 계속 닫혀 있어요. (투표 API만 예외로 요청 시각을 봅니다.)
> 로컬에서 전부 보고 싶다면 `.env.local`에 `LAUNCH_PREVIEW_AT=2027-02-06T00:00:00+09:00`.

## 🧾 영수증

큰소리친 내용은 직접 셸에서 확인할 수 있습니다.

<p align="center"><img src="docs/readme/terminal.svg" alt="npm test 124개 통과, document.cookie 사용 0, data/에는 nuhoxy.db, blockchain 커밋 0" width="88%"></p>

## 🔒 개인정보는 각주가 아니라 기능이다

이 앱이 일부러 *못 하는* 것들. 애초에 데이터를 받지 않으니까요.

- **계정·쿠키·핑거프린팅 없음.** 방문 통계는 SQLite에 날짜별·이벤트별 합계만 남깁니다. GA도 픽셀도 없습니다.
- **생년월일은 집에 있습니다.** 운세는 브라우저에서 계산하고, 전송도 저장도 하지 않습니다.
- **답변도 집에 있습니다.** 채점은 브라우저에서 합니다. 통계에는 “누군가 X 테스트를 끝냄”만 남고, 답변이나 결과는 남지 않습니다.
- **IP는 디스크에 닿기 전에 HMAC** 처리합니다(`IP_HASH_SECRET`). 쓰는 곳은 요청 제한뿐. `X-Real-IP`는 Caddy가 덮어써서 헤더 위조는 소용없습니다.
- **트리의 비공개 키는 주소 조각(`#`)에 실려 다닙니다.** 브라우저는 이 부분을 서버로 보내지 않습니다.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as 트리 주인
    participant Browser as 브라우저
    participant Server as Next.js + SQLite
    Owner->>Browser: 트리 만들기
    Browser->>Server: POST /api/tree
    Server-->>Browser: id + key (저장은 SHA-256(key)만)
    Browser-->>Owner: /tree/{id}/own#35;k={key}
    Note over Browser,Server: #35; 뒤는 브라우저에만 남는다.<br/>접속 로그에도, Referer에도 없다 (/tree는 no-referrer).
    Owner->>Browser: 12/25 이후 비공개 링크 열기
    Browser->>Server: GET /api/tree/{id}/own (키는 요청 헤더로, 주소에는 절대 안 실림)
    Server->>Server: hash(key) == 저장된 해시 && 지금 ≥ 2026-12-25T00:00+09:00 ?
    Server-->>Browser: 💌 편지 (그 전에는 편지 수만)
```

덤으로: 트리 화면에는 광고·외부 스크립트가 없고, 욕설 필터는 공백·기호를 *지운 뒤* 검사하며(`ㅅ.ㅂ` 시도는 좋았어요), 신고된 편지는 즉시 숨겨지고, 운영자는 CLI로 확인합니다. 해킹당할 웹 관리자 화면이 아예 없거든요.

## 🧠 배선도

```mermaid
flowchart LR
    subgraph Phone["📱 당신의 폰"]
      UI["Next.js 페이지<br/>(정적, 미리 빌드)"]
      JS["브라우저에서 계산<br/>채점 · 운세 · 카드 · 공유"]
    end
    subgraph Box["🖥️ M1 한 대"]
      Caddy["Caddy<br/>TLS + X-Real-IP"]
      Next["next start<br/>(PM2)"]
      DB[("nuhoxy.db<br/>node:sqlite")]
    end
    Notion["Notion DB<br/>(선택 CMS)"]
    Files["content/*.ts<br/>(원본)"]

    UI --> Caddy --> Next --> DB
    UI -.-> JS
    Files -- 빌드 --> Next
    Notion -.->|"빌드 때 동기화, 실패하면 파일로"| Next
```

| 층 | 선택 | 이유 |
| --- | --- | --- |
| 프레임워크 | Next.js 16 (App Router), React 19 | 정적 페이지 + API 몇 개를 한 프로세스로 |
| 스타일 | Tailwind CSS 4, Pretendard | 흰 바탕·검은 글자·회색 선 토큰은 [`app/globals.css`](app/globals.css) |
| DB | Node 내장 `node:sqlite` | 의존성 0, 파일 1개, 백업 전략은 `cp` |
| 테스트 | `node --test` + 타입 제거 실행 | Jest도 Vitest도, 돌봐야 할 설정 파일도 없음 |
| CMS | Notion (선택, 빌드 때) | 폰으로 문구 수정. Notion이 죽어도 저장소 파일로 빌드 |
| 호스팅 | M1 한 대에서 PM2 + Caddy | 클라우드는 남의 컴퓨터. 이건 우리 컴퓨터 |

## 🚀 바로 실행

```bash
npm ci
cp .env.example .env.local   # 로컬 개발은 비워 둬도 된다
npm run dev                  # → http://localhost:3000
```

푸시 전 점검 주문:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

> [!TIP]
> `node:sqlite` 때문에 **Node 22.13 이상**이 필요합니다. `npm test`가 `ERR_UNKNOWN_BUILTIN_MODULE`로 터지면 Node가 과거에서 왔다는 뜻.

## 🧪 테스트 하나 추가하기 (~40줄)

테스트는 그냥 TypeScript입니다. 보기마다 주 결과에 **2점**, 필요하면 보조 결과에 **1점**. 최고점이 이기고, 동점이면 먼저 정의한 결과가 이깁니다.

```ts
// content/tests/your-quiz.ts
import { c, q } from "../../lib/tests/define.ts";
import type { Test } from "../../lib/tests/types.ts";

export const yourQuiz: Test = {
  slug: "your-quiz",
  title: "너 혹시 ○○ 아니야?",
  // …subtitle, intro, category, color, emoji, shareText
  questions: [
    q("마지막 하나 남은 치킨 조각 앞에서",
      c("누가 눈독 들이는지 슬쩍 살핀다", "observer"),
      c("아까 각자 몇 조각 먹었는지 이미 세어 둠", "calculator"),
      c("먹고 싶지만 눈치 보다가 양보", "normal", "actor"),   // normal 2점, actor 1점
    ),
  ],
  results: [ /* { key: "observer", title, description, punchline, color, emoji }, … */ ],
};
```

그다음 [`content/tests/index.ts`](content/tests/index.ts)에 넣으면 끝. **도달할 수 없는 결과가 하나라도 있으면** 자동 테스트가 소리를 지릅니다. 모든 결말은 어떤 답 조합으로든 나와야 해요. 아무도 못 보는 숨은 결과 금지.

GUI가 좋다면 Notion에 행을 추가해도 됩니다([docs/notion.md](docs/notion.md)). 같은 slug면 파일을 덮어쓰고, 새 slug면 새 테스트가 생깁니다.

## ⚙️ 환경변수

전체 목록은 [`.env.example`](.env.example). 중요한 것만:

| 변수 | 필수 | 하는 일 |
| --- | --- | --- |
| `IP_HASH_SECRET` | **운영 필수** (16자 이상) | IP HMAC 키. `openssl rand -hex 32` |
| `NEXT_PUBLIC_SITE_URL` | 아니오 | canonical·sitemap·OG 기준 주소. 기본 `https://nuhoxy.com` |
| `DATA_DIR` | 아니오 | `nuhoxy.db` 위치. 기본 `./data` |
| `LAUNCH_PREVIEW_AT` | 개발용 | 오픈 일정을 이 날짜인 척 판정 |
| `TREE_REVEAL_AT` / `TREE_DELETE_AT` | 개발용 | 트리 시간 여행. 시간대를 꼭 붙일 것 |
| `NOTION_*` | 아니오 | 빌드 때 CMS 동기화 |
| `NEXT_PUBLIC_ADSENSE_*` | 아니오 | 둘 다 있을 때만 광고 슬롯 렌더링(트리·진행 화면에는 절대 없음) |

`NEXT_PUBLIC_*` 값은 빌드 때 구워집니다. 바꿨다면 다시 빌드.

## 🗺️ 저장소 지도

```text
nuhoxy/
├── app/            화면, API 라우트, sitemap · robots · OG 이미지
├── components/     화면 부품 (허브, 테스트, 트리, 운세, 밸런스게임)
├── content/        모든 문구: 테스트, 운세, 밸런스게임 문항
├── lib/            두뇌: 채점 엔진, DB, 요청 제한, 욕설 필터, 트리, 카드
├── scripts/        콘텐츠 동기화 + 운영 CLI
├── tests/          node --test (트리 동시성 테스트까지 있음)
├── deploy/         PM2 · Caddy 설정과 배포 가이드
└── docs/           결정 기록, 명세, 인수인계, 문구 검수 보고서
```

## 🛠️ 1인 운영 도구

```bash
npm run stats -- 14          # 최근 14일 pageview/start/complete/save/share
npm run tree -- reports      # 신고된 편지 (다른 명령은 `npm run tree`로 확인)
```

배포, 도메인, “오픈일엔 다시 빌드” 의식은 [deploy/DEPLOY.md](deploy/DEPLOY.md)에.

## 🎨 디자인 규칙

1. **한 화면, 한 메시지.** 스크롤해야 설명되는 화면은 사실 두 화면이다.
2. **흰 바탕, 검은 글자, 강조색 없음.** 색은 이모지 칸과 결과 카드 뒤에만 옅게 깐다. 명도 대비는 눈대중이 아니라 단위 테스트로 검사한다.
3. **세로 폰 우선.** 데스크톱은 1024px부터 따로 짠 배치를 쓴다.
4. **남의 밈·이미지 안 씀.** 모든 드립은 수제.
5. **가짜 숫자 안 씀.** 인구 백분율은 실제 응답 1,000건 이후에만, 밸런스게임 비율은 30표 이후에만. 그 전엔 “집계 중”.

## 🤔 아무도 안 물어본 FAQ

<details>
<summary><b>왜 이름이 “nuhoxy”예요?</b></summary>

“너혹시”를 로마자 표기법을 반쯤 포기한 사람이 옮긴 결과입니다. 빠르게 읽으면 뭔가 의심하는 친구 목소리가 나요.
</details>

<details>
<summary><b>사이코패스 테스트, 진짜예요?</b></summary>

아니요. 전문 검사 문항을 쓰지 않았고, 모든 결과에 그렇게 적혀 있습니다. “계산기 인간형”이 나왔다면 그냥 더치페이를 잘하는 겁니다.
</details>

<details>
<summary><b>왜 [유명 클라우드] 말고 SQLite + 서버 한 대예요?</b></summary>

백엔드가 다루는 건 닉네임, 편지, 해시, 투표 수가 전부입니다. 파일 하나에 들어가요. 월 요금 0원, 벤더 종속 0, 백업 명령은 `cp`.
</details>

<details>
<summary><b>트리는 왜 스스로 삭제돼요?</b></summary>

편지는 크리스마스를 위한 거지, 2031년 개인정보 유출 뉴스를 위한 게 아니니까요. 안 가진 데이터는 샐 수도 없습니다.
</details>

<details>
<summary><b>카카오톡 공유 버튼은요?</b></summary>

카카오 개발자 앱 등록을 기다리는 중. 그 전까지는 Web Share + 링크 복사. 사실 이걸로도 어디든 됩니다.
</details>

<details>
<summary><b>친구 3명 초대하면 결과가 열리는 그거, 안 해요?</b></summary>

안 합니다. 앞으로도요. 다크 패턴은 성장 전략이 아닙니다.
</details>

## 🚫 안 만드는 것

- 회원 계정, 프로필, 팔로워 수
- 웹 관리자 화면 (CLI가 관리자 화면)
- 서버에 답변 저장
- “지금 1,234명이 하는 중” 같은 가짜 카운터
- 두 사람 데이터가 필요한 “케미” 테스트
- 테스트를 진단으로 둔갑시키는 모든 것

## 📚 문서

| 문서 | 용도 |
| --- | --- |
| [CONTEXT.md](CONTEXT.md) | 개발 컨텍스트. 여기서 시작 |
| [docs/handoff.md](docs/handoff.md) | 한 일, 남은 일 |
| [docs/decisions.md](docs/decisions.md) | “이거 왜 이래?”의 모든 답 (D1~D27) |
| [docs/specs/](docs/specs/) | 기능 명세 |
| [docs/modules.md](docs/modules.md) | 공통 모듈 사용법 |
| [docs/human-todo.md](docs/human-todo.md) | 신용카드를 가진 인간만 할 수 있는 일 |

## 👤 누가 운영하나요

개인이 사이드 프로젝트로 운영합니다. **STEADY TO VIVID STUDIO**는 운영 브랜드이며 등록된 법인이 아닙니다.
아직 `LICENSE` 파일이 없습니다. 법적으로는 “구경은 OK, 가져가기는 NO”라는 뜻이에요. 쓰고 싶으면 먼저 물어봐 주세요.

<br>

<p align="center"><img src="docs/readme/eof.svg" alt="EOF — 너 혹시 여기까지 다 읽었어?" width="88%"></p>
