@AGENTS.md
@spec.md

## Project notes

- Stack: Next.js 16 (App Router, `cacheComponents` on), TypeScript, Tailwind CSS 4, Prisma 7 + Supabase Postgres via `@prisma/adapter-pg`. Supabase Storage for score images (P3).
- Connection: runtime uses `DATABASE_URL` (Supabase transaction pooler, 6543); Prisma CLI and `scripts/` use `DIRECT_URL` (session pooler, 5432). `prisma.config.ts` must not throw when they are unset (Vercel runs `prisma generate` on install).
- Deployed on Vercel (function region hnd1, same as the Supabase DB in Tokyo). Routes read the DB at request time (`await connection()` inside `<Suspense>`), so `next build` itself must not need DB env vars.
- The site shows church records: never push while Vercel Authentication (Deployment Protection) is off.
- Reads go through Route Handlers (`/api/lyrics`); mutations through Server Actions in `src/app/actions.ts`, which validate every input (they are public endpoints).
- Domain logic lives in `src/lib/worship/` as pure functions ported from the original artifact; keep behaviour identical to the artifact and cover changes in `worship.test.ts` (`npm test`).
- Import the client only from `@/lib/prisma` (server-only). Generated client lives in `src/generated/prisma` (gitignored).
- Server Components that query the DB sit inside `<Suspense>`. After mutations in Server Actions, call `refresh()` from `next/cache`.
- Dates are stored as `"YYYY-MM-DD"` strings.
- Schema changes: `npm run db:migrate`. Verify with `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
