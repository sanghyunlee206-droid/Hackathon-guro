# 찬양 세트리스트 (Hackathon)

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 · Prisma 7 · Supabase (Postgres + Storage)

기능 명세는 [spec.md](spec.md).

## 현재 상태

- Supabase 연결·테이블 생성·원본 데이터 이관 완료 (세트 487, 곡 388, 가사 227).
- P1 화면 구현: 세트 목록·상세·편집, 검색, 곡 라이브러리·가사 편집, 카톡 복사, 자막 PPT.
- 화면이 DB를 읽으므로 Vercel에 `DATABASE_URL`, `DIRECT_URL`이 있어야 하고, 교회 기록이 보이므로 Vercel Authentication을 켜 둔다.

## 시작

```bash
npm install            # postinstall에서 prisma generate 자동 실행 (DB 접속 불필요)
npm run dev            # http://localhost:3000
npm test               # 핵심 로직 테스트
```

## Supabase 연결 (한 번만)

1. Supabase에서 새 프로젝트 생성 (DB 비밀번호는 따로 보관)
2. 프로젝트 상단 **Connect** → **ORMs** → Prisma 탭의 두 주소를 `.env`에 넣기 (`.env.example` 참고)
   - `DATABASE_URL`: Transaction pooler (6543) — 앱 런타임
   - `DIRECT_URL`: Session pooler (5432) — 마이그레이션·이관
3. 테이블 생성: `npm run db:deploy`
4. 원본 데이터 이관: `npm run db:import -- "<백업 JSON 경로>"`
5. Vercel 프로젝트 **Settings → Environment Variables**에 `DATABASE_URL`, `DIRECT_URL` 추가

## 스크립트

| 명령 | 내용 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` / `start` | 프로덕션 빌드 / 실행 |
| `npm run lint` / `typecheck` / `test` | ESLint / 타입 검사 / 로직 테스트 |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성·적용 + 클라이언트 재생성 (개발용) |
| `npm run db:deploy` | 기존 마이그레이션을 DB에 적용 |
| `npm run db:import -- <json> [--replace]` | 원본 아티팩트 백업 JSON 이관 |
| `npm run db:studio` | Prisma Studio (DB GUI) |

## 구조

```
prisma/
  schema.prisma          # Song, Lyrics, WorshipSet, SetItem, Setting
  migrations/0_init/     # 초기 테이블 생성 SQL
prisma.config.ts         # CLI는 DIRECT_URL 사용
scripts/import-backup.ts # 백업 JSON → DB
public/subtitle-band.png # 자막 PPT 하단 띠 (원본 아티팩트에서 가져옴)
src/
  app/                   # 라우트
  lib/prisma.ts          # PrismaClient 싱글톤 (서버 전용, DATABASE_URL 사용)
  lib/worship/           # 도메인 로직 (DB·화면과 무관한 순수 함수)
  generated/prisma/      # 생성된 클라이언트 (git 제외)
```

## 주의할 점

- `cacheComponents`가 켜져 있어서, DB를 조회하는 Server Component는 `<Suspense>` 안에 둔다.
- 데이터 변경 후 화면 갱신은 Server Action 안에서 `refresh()` (`next/cache`).
- `src/lib/prisma.ts`는 `server-only`라 스크립트(`scripts/`)에서 import할 수 없다. 스크립트는 클라이언트를 직접 만든다.
- 날짜는 `"YYYY-MM-DD"` 문자열로 저장한다 (타임존 문제 방지, 원본과 같은 형식).
