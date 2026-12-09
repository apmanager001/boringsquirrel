# Repository guidance

## Stack

- Next.js 16 App Router, React 19, TypeScript 5, and Tailwind CSS 4 with daisyUI 5.
- MongoDB through both Mongoose models and the MongoDB driver. Better Auth uses the MongoDB driver adapter.
- MDX and remote Markdown are both supported for blog posts.
- The package manager is npm; use `package-lock.json` and keep it in sync.

## Commands

- Install dependencies: `npm ci`
- Development server: `npm run dev`
- Production build: `npm run build`
- Start a built app: `npm start`
- Lint all files: `npm run lint`
- Lint one file or directory: `npm run lint -- app/page.tsx` (replace the path as needed)
- TypeScript check: `npx tsc --noemit`

There is currently no test runner or `test` npm script, and no test files in the repository. Do not claim or invent a test command; use lint and the production build for the current validation baseline.

This is not the Next.js version assumed by older code or documentation. Before changing framework APIs or conventions, read the relevant guide under `node_modules/next/dist/docs/`. In particular, route `params` and `searchParams` are promises in this codebase and should be awaited.

## Architecture and data flow

- `app/` contains App Router routes. Pages and layouts are usually React Server Components; client-side game shells and interactive forms use client components and are kept in `components/`.
- Shared application helpers live in `lib/`; reusable UI lives in `components/`; reusable React email templates live in `emails/`.
- `lib/site.ts` is the source of truth for site metadata, navigation, and the game catalog. Catalog entries include an internal score slug and, when needed, a public `/games/<urlSlug>` route.
- Individual games combine a catalog entry with a route page, an optional route-level OpenGraph image, a game shell under `components/games/<game>/`, and shared daily-score utilities under `lib/games/`.
- API routes live under `app/api/` and commonly use Zod to validate request bodies, Better Auth session helpers for access control, and `NextResponse.json(...)` for responses.
- MongoDB-backed data is split across Mongoose document models in `lib/models/` and direct MongoDB/Better Auth access in `lib/auth-db.ts`, `lib/game-scores.ts`, and related helpers.
- Blog content has two sources: local `app/blog/<slug>/post.mdx` files and the external content service. `lib/blog.ts` selects the source, while `lib/content/client.ts` fetches remote posts and Markdown bodies.
- Authentication is optional and capability-based. `lib/env.ts` determines whether MongoDB, Better Auth, Google OAuth, mail, and Turnstile are configured; features should remain unavailable gracefully rather than assuming these services exist.

## Repository-specific conventions

- Use the `@/*` TypeScript alias for workspace imports (for example, `@/lib/site`), and do not introduce relative chains when an alias is available.
- Preserve internal game slugs. They are persisted as score keys. Use `urlSlug` in `lib/site.ts` for public URL renames and keep redirects in `next.config.ts` for retired URLs.
- When adding or renaming a game URL, update the catalog, route, OpenGraph route, redirect if needed, and leaderboard/scores integration. The internal slug must remain stable.
- Daily score scopes use `normalizeScoreKey` and `CLASSIC_SCORE_KEY` from `lib/games/daily.ts`; submit and query the same `scoreKey`.
- For environment handling, add values to `lib/env.ts` and use its capability helpers. Do not read unrelated environment variables ad hoc across features.
- Two MongoDB connection paths are intentional: `connectToDatabase()`/Mongoose is for Mongoose models, while `connectMongoClient()`/`getMongoDatabase()` supports Better Auth and direct MongoDB collections. Reuse these helpers and do not create separate global clients.
- Mongoose models use `models.ModelName || model("ModelName", schema)` to avoid model re-registration issues under hot reload.
- Local blog post frontmatter is validated by `assertFrontmatter` in `lib/blog.ts`. Required fields include `title`, `description`, `date`, `updated`, `category`, `readingTime`, and `draft`; optional arrays default to empty arrays.
- Keep the local-MDX and remote-content branches compatible. Remote posts use `fromRemote()` in `lib/blog.ts`, and remote Markdown is rendered by `PostMarkdown`; local posts load their component with `loadPostComponent`.
- Published-post caching is tag-based through `CONTENT_TAG` (`"content"`), for one hour; drafts and scheduled posts use no-store fetching. Revalidation for content changes is handled by `app/api/revalidate/route.ts`.
- Server actions are marked `"use server"` and live next to their forms in `app/*/actions.ts` or can be colocated. Preserve structured field-error state and capability fallbacks.
- Use `buildMetadata()` and `buildGameMetadata()` from `lib/site.ts` for page metadata, and the JSON-LD helpers from `lib/structured-data.ts` for structured data.
- Keep route-level or shared OpenGraph images separate where already established; route files can export Next.js image responses.
- Preserve the standalone build configuration and `outputFileTracingRoot` in `next.config.ts`, and update MDX configuration there rather than adding independent loaders.
- Tailwind 4 CSS and daisyUI theme primitives are centralized in `app/globals.css`; theme initialization happens before paint in `app/layout.tsx` and uses `suppressHydrationWarning` on the `<html>` element.
