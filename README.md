# 너혹시 (nuhoxy)

**English** · [한국어](README.ko.md)

A small Korean quiz site: personality levels and types, joke exams, a new-year fortune, and a "guess what your friend picked" game. No sign-up, one to three minutes each, built for phones and for links dropped into group chats.

## How it works

- Every quiz is one file in `content/items/`. Add a file and it is registered, checked and listed.
- Each format (`level`, `type`, `exam`, `pick`, `fortune`) lives in `kinds/<kind>/`.
- Answers and birth dates stay on the device; results are computed there. The only exception is the guessing game, which carries five picks in the link as a short code.
- Characters are drawn by code (`lib/face`), so pages, saved images and link previews share the same art.
- Analytics are daily totals in a single SQLite file. No cookies, no visitor IDs, no stored IP addresses.

Built with Next.js 16, React 19, Tailwind CSS 4 and Node's built-in `node:sqlite`.

## Run it

Needs Node 22.13 or later.

```bash
npm ci
npm run dev
```

No environment variables are needed for development. The optional ones are listed in [.env.example](.env.example).

| Command | What it does |
| --- | --- |
| `npm run content:check` | Checks lengths, result distribution and sources; also runs before every build |
| `npm run lint`, `npm run typecheck`, `npm test` | Code checks |
| `CONTENT_PREVIEW=1 npm run build` | Builds with unreviewed content included |
| `npm run stats` | Prints daily visitors and visit totals |

A production build shows only content that a person has read and approved (`review`) and whose `publishAt` has passed.

## Docs (Korean)

- [docs/spec.md](docs/spec.md): what the site is and the promises it keeps
- [docs/handoff.md](docs/handoff.md): how to publish a new quiz
- [CONTEXT.md](CONTEXT.md): folders and terms
- [deploy/DEPLOY.md](deploy/DEPLOY.md): deployment (one Ubuntu server with PM2, Caddy and a systemd timer)

The results are for fun and are not a diagnosis. There is no license file; please ask before reusing the text or artwork.
