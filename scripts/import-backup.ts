// 원본 아티팩트 백업 JSON → DB 이관
// 사용: npm run db:import -- <백업 JSON 경로> [--replace]
//   --replace  기존 곡·세트·가사를 모두 지우고 다시 넣는다 (없으면 DB가 비어 있을 때만 실행)
import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { parseBackup } from "../src/lib/worship/backup";

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const replace = args.includes("--replace");
  if (!file) throw new Error("사용법: npm run db:import -- <백업 JSON 경로> [--replace]");

  const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DIRECT_URL 또는 DATABASE_URL을 .env에 설정하세요.");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

  try {
    const data = parseBackup(JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, "")));
    const songs = Object.values(data.songs);
    console.log(`읽음: 곡 ${songs.length} · 세트 ${data.sets.length} · 가사 ${Object.keys(data.lyrics).length}`);

    const existing = (await prisma.song.count()) + (await prisma.worshipSet.count());
    if (existing && !replace) throw new Error("DB에 이미 데이터가 있습니다. 덮어쓰려면 --replace를 붙이세요.");

    await prisma.$transaction(
      async (tx) => {
        if (replace) {
          await tx.setItem.deleteMany();
          await tx.worshipSet.deleteMany();
          await tx.lyrics.deleteMany();
          await tx.song.deleteMany();
        }
        await tx.song.createMany({
          data: songs.map((s) => ({
            id: s.id, title: s.title, aliases: s.aliases, hymn: s.hymn, tempo: s.tempo,
            note: s.note, hasLyrics: s.hasLyrics, autoLyrics: s.autoLyrics,
          })),
        });
        await tx.lyrics.createMany({
          data: Object.entries(data.lyrics).map(([songId, text]) => ({
            songId, text, source: data.songs[songId].autoLyrics ? "score-auto" : "manual",
          })),
        });
        await tx.worshipSet.createMany({
          data: data.sets.map((s) => ({ id: s.id, date: s.date, type: s.type, label: s.label })),
        });
        await tx.setItem.createMany({
          data: data.sets.flatMap((s) =>
            s.items.map((it, position) => ({
              setId: s.id, position, songId: it.songId, title: it.title, key: it.key, group: it.group,
              chorus: it.chorus, notes: it.notes, hymn: it.hymn, mark: it.mark,
            })),
          ),
        });
        if (data.settings) {
          await tx.setting.upsert({
            where: { key: "ppt" },
            create: { key: "ppt", value: data.settings as object },
            update: { value: data.settings as object },
          });
        }
      },
      { timeout: 120_000 },
    );

    console.log(`완료: 세트 ${await prisma.worshipSet.count()}개 · 곡 ${await prisma.song.count()}곡`);
    if (data.warnings.length) {
      console.log(`\n확인할 항목 ${data.warnings.length}개:`);
      for (const w of data.warnings) console.log("  - " + w);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
