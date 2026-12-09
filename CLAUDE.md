# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev`: dev server on :3000. It runs with `--webpack` on purpose (MDX loader config), so don't switch it to Turbopack.
- `npm run build`: production build (`output: "standalone"`, deployed on Coolify).
- `npm run lint`: ESLint (flat config, `eslint-config-next`).
- `npx tsc --noEmit`: type check.
- There is no test suite.

`outputFileTracingRoot` is pinned to this folder because the parent directory (`C:\backup\CoolifyServer`) holds unrelated projects that have their own lockfiles. Keep it.

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind 4 + daisyUI 5, lucide-react icons, MongoDB (the Mongoose and native drivers both), better-auth, nodemailer (Zoho SMTP), zod, MDX. The original product brief is in `prompt.md`: features, the daisyUI color palette, and the blog frontmatter fields.

## Architecture

### Optional configuration
All env access goes through `lib/env.ts`, which has `hasMongoConfig()`, `hasBetterAuthConfig()`, `hasMailConfig()`, `hasGoogleAuthConfig()` and `hasTurnstileConfig()`. Features turn themselves off when their config is missing:
- `connectToDatabase()` returns `null` when there is no Mongo URI.
- `auth` in `lib/auth.ts` is `null` when better-auth isn't configured.
- Turnstile verification passes when no keys are set.

New code should follow the same pattern and must not assume a service is available.

### Two Mongo connections
- `lib/db.ts`: a Mongoose connection for app data. Models live in `lib/models/`.
- `lib/auth-db.ts`: a native `MongoClient` used only by better-auth's `mongodbAdapter`.

Both are cached on `global` so they survive dev hot reloads.

### Auth and roles
`lib/auth.ts` configures better-auth with the `admin` and `username` plugins, email and password login, and optional Google OAuth, mounted at `app/api/auth/[...all]`. Server code uses the session helpers to get a `SessionIdentity` (`isAdmin`, `emailVerified`, ...). Roles are comma-separated strings, so check them with `hasAdminRole()`. Saving a score requires a **verified** email. Admin pages and actions (`app/admin/`) redirect anyone who isn't an admin.

### Blog: two content sources
`lib/blog.ts` decides where posts come from:
- **Content service** (used when `CONTENT_API_URL` and `CONTENT_API_KEY` are set). `lib/content/client.ts` fetches from an external service at `/api/v1/boringsquirrel/...`, so posts publish without a redeploy. Responses are cached for 1h under the `content` tag. The service calls `POST /api/revalidate` (Bearer `CONTENT_API_KEY`), which expires that tag and revalidates `/blog`, `/`, the sitemap and the RSS feed. Drafts are fetched with `no-store`.
- **Local MDX** (the fallback): `app/blog/<slug>/post.mdx`, with frontmatter parsed by gray-matter.

`.env.local` points at a local content service on :3100. Remove those lines to use the local MDX posts.

Drafts are shown only when `NODE_ENV !== "production"`.

`lib/content/render.tsx` renders Markdown plus `remark-directive` syntax. It is a **copy** of the same file in the content-service repo and in a sister site. Keep the copies identical, and pass site-specific directive components in when you call it instead of editing the shared logic. MDX element overrides (`Callout`, `HoverTips`, links, images) are in `mdx-components.tsx`.

Likes, views, comments and comment reports are stored in Mongo and served by `app/api/blog/[slug]/...`.

### Games
- **Registry**: `lib/site.ts` (`GameEntry[]`) holds each game's SEO metadata, how-to-play text and its `draft` and `hasDaily` flags.
- **`slug` vs `urlSlug`**: `slug` is the internal ID that scores are stored under, so never change it for a live game. Renamed games keep the old `slug` and add a `urlSlug`:
  - `wordle` → `/games/nutcracker`
  - `waffle` → `/games/kitswitch`
  - `cave-diver` → `/games/stash-finder`

  `next.config.ts` has 308 redirects from the old URLs. Always build links with `gamePath()` or `gamePathForSlug()`.
- **Per-game files**:
  - `app/games/<urlSlug>/page.tsx` and `opengraph-image.tsx`
  - puzzle generation and logic in `lib/games/<game>.ts`
  - a server `*-game-shell.tsx` that builds the initial puzzle
  - a client `*-game.tsx` component in `components/games/`

  Files for the renamed games still use the old names (`waffle-game.tsx`, `wordle-game.tsx`, `lib/games/waffle.ts`).
- **Daily mode** (`lib/games/daily.ts`): `?mode=daily&day=YYYY-MM-DD` builds a deterministic puzzle for that date. Scores are kept separate by `scoreKey`: `"classic"` or `"daily:YYYY-MM-DD"`.
- **Scores**: `GET`/`POST /api/games/[slug]/scores` (zod-validated) and `lib/game-scores.ts`. A new game that saves scores must be added to `SupportedScoreGameSlug` and to `isSupportedScoreGame`.
- **Shared UI**: `score-panel`, `game-over-modal`, `game-info-drawer` and `GameHowToPlay`/`GameStructuredData` (JSON-LD).

### SEO
SEO is a core goal of this site:
- Build page metadata with `buildMetadata()` and `buildGameMetadata()` from `lib/site.ts`.
- Structured data is in `lib/structured-data.ts` and `components/json-ld.tsx`.
- Shared OG-image helpers are in `lib/og.tsx`.
- Other SEO routes: `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`, `app/rss.xml`.

### Email
Each template is a folder in `emails/<name>/index.ts` that returns HTML built with `renderEmailFrame` from `emails/_shared.ts`. Templates are sent through `sendMail` in `lib/mail.ts`. `nodemailer` is listed in `serverExternalPackages`.

## Gotchas
- `.gitignore` ignores `*.md` and all `.env*` files. `CLAUDE.md`, `AGENTS.md` and `README.md` are tracked anyway. Any other new `.md` file needs `git add -f`.
- `prompt.md` is not tracked because of the `*.md` rule. `.mdx` files don't match that rule, so they are tracked.
