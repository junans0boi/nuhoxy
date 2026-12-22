<div align="center">

**English** · [한국어](README.ko.md)

<img src="docs/readme/hero.svg" alt="너 혹시…? — nuhoxy" width="100%">

<br>

[![Next.js 16](https://img.shields.io/badge/Next.js-16-0D0D0D?style=flat-square&logo=nextdotjs&logoColor=C8FF00)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-0D0D0D?style=flat-square&logo=react&logoColor=C8FF00)](https://react.dev)
[![Node ≥ 22.13](https://img.shields.io/badge/node-%E2%89%A5%2022.13-0D0D0D?style=flat-square&logo=nodedotjs&logoColor=C8FF00)](https://nodejs.org)
[![DB: one file](https://img.shields.io/badge/database-node%3Asqlite%20(one%20file)-0D0D0D?style=flat-square&logo=sqlite&logoColor=C8FF00)](https://nodejs.org/api/sqlite.html)
[![tests: node --test](https://img.shields.io/badge/tests-node%20----test-0D0D0D?style=flat-square&logo=checkmarx&logoColor=C8FF00)](tests/)
[![cookies: 0](https://img.shields.io/badge/cookies-0-C8FF00?style=flat-square)](#-privacy-is-a-feature-not-a-footer)
[![login: never](https://img.shields.io/badge/login-never-C8FF00?style=flat-square)](#-privacy-is-a-feature-not-a-footer)

**A mobile web toy box of “너 혹시 ○○ 아니야?” (“are you, by any chance, a ○○?”) quizzes and seasonal stuff.**<br>
No sign-up. No cookies. No blockchain. Just you, a phone, and a slightly too accurate result card.

</div>

---

> [!NOTE]
> The service itself is in **Korean** 🇰🇷. This README is bilingual because the code is not.
> Everything that says “diagnosis” here means “vibes”. Results are for fun, not a clinical assessment.

## Table of contents

- [TL;DR](#tldr)
- [The menu](#-the-menu)
- [Launch calendar](#-launch-calendar)
- [Receipts](#-receipts)
- [Privacy is a feature, not a footer](#-privacy-is-a-feature-not-a-footer)
- [How it's wired](#-how-its-wired)
- [Quickstart](#-quickstart)
- [Adding a quiz in ~40 lines](#-adding-a-quiz-in-40-lines)
- [Configuration](#-configuration)
- [Repo map](#-repo-map)
- [Ops for one human](#-ops-for-one-human)
- [Design rules](#-design-rules)
- [FAQ nobody asked](#-faq-nobody-asked)
- [Non-goals](#-non-goals)
- [Docs](#-docs)

## TL;DR

```text
nuhoxy = quizzes + a Christmas letter tree + a 2027 fortune + a "minority report" balance game
       - accounts - cookies - third-party analytics - your birthday ever touching a server
       + one SQLite file
```

Every quiz opens with **“너 혹시…?”** (“are you, by any chance…?”) — the most Korean way to accuse a friend of something.
You tap through 10–15 questions, get a result, save it as a 1080×1920 story card, and send it to the group chat to start a fight.

## 🍱 The menu

| Route | What it is | Stored on the server |
| --- | --- | --- |
| `/` | Hub: seasonal banner, category filter, search | nothing |
| `/tree` | 🎄 **Christmas letter tree.** Friends hang letters on your tree; only you can read them, and only after **12/25 00:00 KST**. Everything self-destructs on **2027-01-31**. | nickname, letters, key *hash* |
| `/t/dopamine` | ⚡ 너 혹시 도파민 중독이야? — *Are you a dopamine addict?* (12 Q) | nothing (scored in your browser) |
| `/t/psycho` | 🧊 너 혹시 사이코패스 아니야? — *Wait, are you a psychopath?* (15 Q) | nothing |
| `/t/quit` | 💼 너 혹시 1년 안에 퇴사할 상이야? — *Will you quit within a year?* (12 Q) | nothing |
| `/t/love` | 💘 너 혹시 연애할 때 이런 사람이었어? — *Were you like this when dating?* (12 Q) | nothing |
| `/t/meme` | 🪪 너 혹시 어떤 직장인 밈이야? — *Which office-worker meme are you?* (10 Q) | nothing |
| `/t/minority` | ⚖️ Minority-report balance game: can you pick the side fewer people pick? | your vote |
| `/fortune` | 🔮 2027 New Year fortune. Your birthdate **never leaves the browser**. | nothing |

Results live at `/r/[slug]/[result]`, so a shared link lands on *your* result, not on question 1.
Append `?f=<result-key>` and your friend gets a “you got X, what about me?” comparison.
Link previews (OG images) are rendered at build time, so your group chat never waits on a cold server.

## 📅 Launch calendar

Content unlocks on a schedule that lives in exactly one place: [`lib/launch.ts`](lib/launch.ts).
Before its date a route is a plain 404 — not hidden, not “coming soon”, just *not there*.

```mermaid
gantt
    title nuhoxy release train (KST)
    dateFormat YYYY-MM-DD
    axisFormat %m/%d
    section 🎄 Tree
    Tree opens                 :milestone, 2026-12-19, 0d
    Letters unlock             :milestone, 2026-12-25, 0d
    Tree self-destructs        :crit, milestone, 2027-01-31, 0d
    section Wave 1
    fortune · dopamine         :2027-01-09, 30d
    section Wave 2
    psycho · quit · love       :2027-01-16, 30d
    section Wave 3
    meme · minority            :2027-02-06, 30d
```

> [!IMPORTANT]
> Pages are statically generated, so “is it open yet?” is decided by **build time**.
> Rebuild after midnight KST on launch day, or the door stays shut. (The vote API is the one exception — it checks request time.)
> Want to see everything locally? `LAUNCH_PREVIEW_AT=2027-02-06T00:00:00+09:00` in `.env.local`.

## 🧾 Receipts

Bold claims, verifiable from your own shell:

<p align="center"><img src="docs/readme/terminal.svg" alt="npm test: 124 pass. document.cookie usages: 0. data/ holds nuhoxy.db. blockchain commits: 0." width="88%"></p>

## 🔒 Privacy is a feature, not a footer

Things this app deliberately *cannot* do, because it never gets the data in the first place:

- **No accounts, no cookies, no fingerprinting.** Visit stats are daily totals per event in SQLite. That's it. No GA, no pixels.
- **Your birthdate stays home.** The fortune is computed client-side; nothing is sent or stored.
- **Quiz answers stay home.** Scoring runs in the browser. Analytics record “someone finished quiz X” — never your answers, never which result you got.
- **IPs are HMAC'd** with a server secret (`IP_HASH_SECRET`) before they touch disk, and only for rate limits. Caddy overwrites `X-Real-IP`, so spoofed headers go nowhere.
- **The tree's private key rides in the URL fragment**, which browsers never send to servers:

```mermaid
sequenceDiagram
    autonumber
    actor Owner
    participant Browser
    participant Server as Next.js + SQLite
    Owner->>Browser: create tree
    Browser->>Server: POST /api/tree
    Server-->>Browser: id + key (stores only SHA-256(key))
    Browser-->>Owner: /tree/{id}/own#35;k={key}
    Note over Browser,Server: Everything after #35; stays in the browser.<br/>Not in access logs. Not in Referer (no-referrer on /tree).
    Owner->>Browser: open private link after 12/25
    Browser->>Server: GET /api/tree/{id}/own (key in a request header, never in the URL)
    Server->>Server: hash(key) == stored hash && now ≥ 2026-12-25T00:00+09:00 ?
    Server-->>Browser: 💌 letters (before that: just a count)
```

Plus: no ads or external scripts on tree pages, profanity is filtered *after* stripping spaces and symbols (nice try, `ㅅ.ㅂ`), reports hide a letter instantly, and the operator reviews them from a CLI because there is no admin panel to get hacked.

## 🧠 How it's wired

```mermaid
flowchart LR
    subgraph Phone["📱 your phone"]
      UI["Next.js pages<br/>(static, prebuilt)"]
      JS["client-side scoring<br/>fortune · cards · share"]
    end
    subgraph Box["🖥️ one M1 machine"]
      Caddy["Caddy<br/>TLS + X-Real-IP"]
      Next["next start<br/>(PM2)"]
      DB[("nuhoxy.db<br/>node:sqlite")]
    end
    Notion["Notion DB<br/>(optional CMS)"]
    Files["content/*.ts<br/>(source of truth)"]

    UI --> Caddy --> Next --> DB
    UI -.-> JS
    Files -- build --> Next
    Notion -.->|"build-time sync, falls back to files"| Next
```

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | static pages + a few API routes in one process |
| Styling | Tailwind CSS 4, Pretendard | white, ink and gray-line tokens in [`app/globals.css`](app/globals.css) |
| Database | Node's built-in `node:sqlite` | zero dependencies, one file, `cp` is the backup strategy |
| Tests | `node --test` with type stripping | no Jest, no Vitest, no config file to babysit |
| CMS | Notion (optional, build-time) | edit copy from a phone; repo files still win if Notion is down |
| Hosting | PM2 + Caddy on a single M1 | the cloud is just someone else's computer; this is ours |

## 🚀 Quickstart

```bash
npm ci
cp .env.example .env.local   # fine to leave empty for local dev
npm run dev                  # → http://localhost:3000
```

The pre-flight checklist before you push anything:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

> [!TIP]
> Requires **Node ≥ 22.13** for `node:sqlite`. If `npm test` explodes with `ERR_UNKNOWN_BUILTIN_MODULE`, your Node is from the past.

## 🧪 Adding a quiz in ~40 lines

Quizzes are plain TypeScript. Each choice gives **2 points** to its main result and optionally **1 point** to a secondary one. Highest score wins; ties go to whichever result is defined first.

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
      c("먹고 싶지만 눈치 보다가 양보", "normal", "actor"),   // 2 pts normal, 1 pt actor
    ),
  ],
  results: [ /* { key: "observer", title, description, punchline, color, emoji }, … */ ],
};
```

Then add it to [`content/tests/index.ts`](content/tests/index.ts). The test suite will yell at you if **any result is unreachable** — every ending must be achievable by some sequence of answers. No dead ends, no secret results nobody can get.

Prefer a GUI? Add a row in Notion instead ([docs/notion.md](docs/notion.md)). Same slug overrides the file; a new slug adds a new quiz.

## ⚙️ Configuration

Full list in [`.env.example`](.env.example). The ones that matter:

| Variable | Required | What it does |
| --- | --- | --- |
| `IP_HASH_SECRET` | **prod: yes** (16+ chars) | HMAC key for IPs. `openssl rand -hex 32` |
| `NEXT_PUBLIC_SITE_URL` | no | canonical / sitemap / OG base. Default `https://nuhoxy.com` |
| `DATA_DIR` | no | where `nuhoxy.db` lives. Default `./data` |
| `LAUNCH_PREVIEW_AT` | dev only | pretend it's this date for the launch calendar |
| `TREE_REVEAL_AT` / `TREE_DELETE_AT` | dev only | time-travel the tree. Always include a time zone |
| `NOTION_*` | no | build-time CMS sync |
| `NEXT_PUBLIC_ADSENSE_*` | no | ad slots render only when both are set (never on tree or in-progress screens) |

`NEXT_PUBLIC_*` values are baked in at build time. Changed one? Rebuild.

## 🗺️ Repo map

```text
nuhoxy/
├── app/            routes, API handlers, sitemap · robots · OG images
├── components/     UI pieces (hub, tests, tree, fortune, minority)
├── content/        all the copy: quizzes, fortunes, balance-game questions
├── lib/            the brains: scoring engine, DB, rate limit, profanity filter, tree, cards
├── scripts/        content sync + operator CLIs
├── tests/          node --test suites (yes, including concurrency tests for the tree)
├── deploy/         PM2 + Caddy config and the deploy guide
└── docs/           decisions, specs, handoff notes, content reviews
```

## 🛠️ Ops for one human

```bash
npm run stats -- 14          # pageview/start/complete/save/share for the last 14 days
npm run tree -- reports      # reported letters (run `npm run tree` to see the other commands)
```

Deployment, domain notes and the “rebuild on launch day” ritual: [deploy/DEPLOY.md](deploy/DEPLOY.md).

## 🎨 Design rules

1. **One screen, one message.** If a screen needs a scroll to explain itself, it's two screens.
2. **White background, black text, no accent color.** Color only shows up, faintly, behind emoji and result cards. Contrast is unit-tested, not eyeballed.
3. **Portrait phone first.** Desktop gets its own layout from 1024px.
4. **No borrowed memes or images.** Every joke is home-made.
5. **No fake numbers.** Population percentages appear only after 1,000 real responses; balance-game ratios only after 30 votes. Until then: “집계 중” (*counting…*).

## 🤔 FAQ nobody asked

<details>
<summary><b>Why “nuhoxy”?</b></summary>

“너혹시” (*neo-hok-si*), romanized by someone who gave up on official romanization halfway through. Say it fast and it sounds like a suspicious friend.
</details>

<details>
<summary><b>Is the psychopath test real?</b></summary>

No. It uses no clinical items and says so on every result. If you got “계산기 인간형” (*human calculator*), you probably just split the bill well.
</details>

<details>
<summary><b>Why SQLite on one machine instead of [insert cloud]?</b></summary>

The whole backend is a nickname, a letter, a hash, and some vote counts. That fits in one file. Zero monthly bill, zero vendor lock-in, and the backup command is `cp`.
</details>

<details>
<summary><b>Why does the tree delete itself?</b></summary>

Letters are for Christmas, not for a data breach in 2031. Data you don't keep can't leak.
</details>

<details>
<summary><b>Where's the Kakao share button?</b></summary>

Waiting on a Kakao developer app registration. Until then: Web Share API + copy link, which work everywhere anyway.
</details>

<details>
<summary><b>Can I invite 3 friends to unlock my result?</b></summary>

No, and you never will. Dark patterns are not a growth strategy.
</details>

## 🚫 Non-goals

- User accounts, profiles, follower counts
- A web admin panel (the CLI is the admin panel)
- Storing quiz answers server-side
- Fake “1,234 people are taking this now” counters
- “Chemistry” tests that need two people's data
- Anything that turns a quiz into a diagnosis

## 📚 Docs

| Doc | For |
| --- | --- |
| [CONTEXT.md](CONTEXT.md) | dev context, start here |
| [docs/handoff.md](docs/handoff.md) | what's done, what's left |
| [docs/decisions.md](docs/decisions.md) | every “why is it like this?” (D1–D27) |
| [docs/specs/](docs/specs/) | feature specs |
| [docs/modules.md](docs/modules.md) | shared modules and how to use them |
| [docs/human-todo.md](docs/human-todo.md) | things only a human with a credit card can do |

(Internal docs are in Korean. Your browser's translate button is your friend.)

## 👤 Who runs this

One person, as a side project, under the label **STEADY TO VIVID STUDIO** — a brand name, not a registered company.
There's no `LICENSE` file yet, which legally means “look, but don't take”. Ask first.

<br>

<p align="center"><img src="docs/readme/eof.svg" alt="EOF — 너 혹시 여기까지 다 읽었어?" width="88%"></p>
