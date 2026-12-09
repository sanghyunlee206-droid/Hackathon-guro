import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // env()는 값이 없으면 예외를 던져 CI/Vercel의 `prisma generate`(postinstall)가 실패한다.
    // generate는 DB 접속이 필요 없으므로 process.env로 읽는다. migrate/seed 땐 반드시 설정할 것.
    url: process.env.DATABASE_URL,
  },
});
