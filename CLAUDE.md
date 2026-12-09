@AGENTS.md

## Project notes

- Stack: Next.js 16 (App Router, `cacheComponents` on), TypeScript, Tailwind CSS 4, Prisma 7 + SQLite via `@prisma/adapter-better-sqlite3`.
- Import the client only from `@/lib/prisma` (server-only). Generated client lives in `src/generated/prisma` (gitignored; `npm run postinstall` / `npx prisma generate`).
- Server Components that query the DB must `await io()` from `next/cache` before the query and sit inside `<Suspense>`; otherwise the sync driver's result is baked into the static shell at build time.
- After mutations in Server Actions, call `refresh()` from `next/cache`.
- Schema changes: `npm run db:migrate` (runs `prisma migrate dev` + `prisma generate`).
- Verify with `npm run typecheck`, `npm run lint`, `npm run build`.
