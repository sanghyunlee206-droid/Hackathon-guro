# Hackathon Starter

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 · Prisma 7 (SQLite)

## 현재 상태

- **앱 코드는 DB를 사용하지 않는다.** Vercel에 환경변수 없이 그대로 배포된다.
- Prisma는 설정만 되어 있다 (스키마, `src/lib/prisma.ts`, 시드). 로컬 SQLite로 실험은 가능하지만
  **Vercel에서는 SQLite가 동작하지 않으므로**, 배포 환경에서 DB를 쓰려면 호스팅 DB(Postgres 등)로 전환해야 한다.

## 시작

```bash
npm install            # postinstall에서 prisma generate 자동 실행 (DATABASE_URL 불필요)
npm run dev            # http://localhost:3000
```

로컬에서 DB를 실험할 때만:

```bash
cp .env.example .env
npm run db:migrate     # dev.db 생성 + 마이그레이션 적용
npm run db:seed        # 샘플 데이터 (선택)
```

## 스크립트

| 명령 | 내용 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` / `start` | 프로덕션 빌드 / 실행 |
| `npm run lint` / `typecheck` | ESLint / 타입 검사 |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성·적용 + 클라이언트 재생성 |
| `npm run db:push` | 마이그레이션 파일 없이 스키마만 DB에 반영 (빠른 실험용) |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run db:reset` | DB 초기화 후 마이그레이션·시드 재적용 |

## 구조

```
prisma/
  schema.prisma        # 모델 정의 (User, Post 샘플)
  seed.ts              # 시드 스크립트
  migrations/          # 마이그레이션 이력
prisma.config.ts       # Prisma 7 설정 (DB URL, 시드 명령)
src/
  app/                 # 라우트
  lib/prisma.ts        # PrismaClient 싱글톤 — 서버 코드에서 import { prisma } from "@/lib/prisma"
  generated/prisma/    # 생성된 클라이언트 (git 제외)
```

## DB를 붙일 때 주의할 점

- **DB 조회 컴포넌트에는 `await io()`** (`next/cache`)를 먼저 호출하고 `<Suspense>`로 감싼다.
  `cacheComponents`가 켜져 있고 better-sqlite3가 동기 드라이버라, 빠뜨리면 빌드 시점 데이터가 정적 페이지에 고정된다.
- 데이터 변경 후 화면 갱신은 Server Action 안에서 `refresh()` (`next/cache`).
- Prisma 7은 `migrate dev`가 클라이언트를 자동 생성하지 않는다. `npm run db:migrate`는 generate까지 묶어 둠.
- Postgres로 바꿀 때: `schema.prisma`의 provider, `@prisma/adapter-pg` 설치, `src/lib/prisma.ts`의 어댑터 교체, `prisma/migrations` 삭제 후 재생성.
