import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // CLI(마이그레이션)는 Supabase Session pooler(5432)인 DIRECT_URL을 쓴다.
    // 앱 런타임은 src/lib/prisma.ts에서 Transaction pooler(6543)인 DATABASE_URL을 쓴다.
    // env()는 값이 없으면 예외를 던져 Vercel의 `prisma generate`(postinstall)가 실패하므로 process.env로 읽는다.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
