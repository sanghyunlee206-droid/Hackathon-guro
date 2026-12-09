"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { toSongInfo } from "@/lib/worship/data";
import { isISODate } from "@/lib/worship/dates";
import { findSongByTitle } from "@/lib/worship/match";
import { compact } from "@/lib/worship/text";
import { GROUPS, SET_TYPES, groupRank, type Group, type SetType, type SongCatalog } from "@/lib/worship/types";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

// Server Action은 공개 엔드포인트다: 클라이언트가 보낸 값을 모두 검증한다.
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const intOrNull = (v: unknown) => {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  return Number.isInteger(n) && n > 0 && n < 10000 ? n : null;
};
const strList = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 100)).filter(Boolean).slice(0, 20) : []);
const newSongId = () => "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

async function loadCatalog(): Promise<SongCatalog> {
  const songs = await prisma.song.findMany();
  return Object.fromEntries(songs.map((s) => [s.id, toSongInfo(s)]));
}

export interface SetInput {
  origId: string | null;
  date: string;
  type: string;
  label: string;
  items: { title: string; key: string; group: string; chorus: boolean; notes: string[]; hymn: number | null; mark: string | null }[];
}

/** 세트 저장. 새 제목은 곡 라이브러리에 추가한다. 저장된 세트 id를 돌려준다. */
export async function saveSet(input: SetInput): Promise<ActionResult<string>> {
  const date = str(input?.date, 10);
  if (!isISODate(date)) return { ok: false, error: "날짜를 입력하세요." };
  const type = (SET_TYPES as readonly string[]).includes(input.type) ? (input.type as SetType) : "기타";
  const origId = input.origId ? str(input.origId, 40) : null;
  const rawItems = Array.isArray(input.items) ? input.items.slice(0, 60) : [];

  try {
    const catalog = await loadCatalog();
    const newSongs: { id: string; title: string }[] = [];
    const items = rawItems
      .map((it, i) => {
        const title = str(it?.title, 120);
        if (!title) return null;
        let songId = findSongByTitle(catalog, title) ?? newSongs.find((s) => compact(s.title) === compact(title))?.id ?? null;
        if (!songId) {
          songId = newSongId();
          newSongs.push({ id: songId, title });
        }
        const group: Group = (GROUPS as readonly string[]).includes(it.group) ? (it.group as Group) : "본 세트";
        return {
          i, songId, group,
          title: catalog[songId]?.title ?? title,
          key: str(it.key, 20),
          chorus: !!it.chorus,
          notes: strList(it.notes),
          hymn: intOrNull(it.hymn),
          mark: str(it.mark, 10) || null,
        };
      })
      .filter((x) => x !== null)
      // 묶음 순서대로 (같은 묶음 안에서는 적은 순서 유지)
      .sort((a, b) => groupRank(a.group) - groupRank(b.group) || a.i - b.i);

    // id: 날짜 기반. 날짜가 바뀌었거나 새 세트면 새 id (같은 날 둘째는 -2, -3 …)
    let id = origId;
    if (!id || id.slice(0, 10) !== date) {
      const taken = new Set((await prisma.worshipSet.findMany({ where: { date }, select: { id: true } })).map((s) => s.id));
      id = date;
      for (let k = 2; taken.has(id) && id !== origId; k++) id = `${date}-${k}`;
    }
    const finalId = id;

    await prisma.$transaction(async (tx) => {
      if (newSongs.length) await tx.song.createMany({ data: newSongs });
      if (origId && origId !== finalId) await tx.worshipSet.delete({ where: { id: origId } });
      await tx.worshipSet.upsert({
        where: { id: finalId },
        create: { id: finalId, date, type, label: str(input.label, 100) },
        update: { date, type, label: str(input.label, 100) },
      });
      await tx.setItem.deleteMany({ where: { setId: finalId } });
      await tx.setItem.createMany({
        data: items.map((it, position) => ({
          setId: finalId, position, songId: it.songId, title: it.title, key: it.key, group: it.group,
          chorus: it.chorus, notes: it.notes, hymn: it.hymn, mark: it.mark,
        })),
      });
    });
    refresh();
    return { ok: true, data: finalId };
  } catch (e) {
    console.error("saveSet", e);
    return { ok: false, error: "저장하지 못했습니다. 잠시 후 다시 눌러 주세요." };
  }
}

export async function deleteSet(id: string): Promise<ActionResult> {
  try {
    await prisma.worshipSet.delete({ where: { id: str(id, 40) } });
    refresh();
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("deleteSet", e);
    return { ok: false, error: "삭제하지 못했습니다." };
  }
}

export interface SongInput {
  id: string;
  title: string;
  aliases: string;
  hymn: string;
  note: string;
  lyrics: string;
}

export async function saveSong(input: SongInput): Promise<ActionResult> {
  const id = str(input?.id, 40);
  const title = str(input?.title, 120);
  if (!id || !title) return { ok: false, error: "제목을 입력하세요." };
  try {
    const catalog = await loadCatalog();
    if (!catalog[id]) return { ok: false, error: "곡을 찾을 수 없습니다." };
    const dup = findSongByTitle(catalog, title);
    if (dup && dup !== id) return { ok: false, error: "같은 제목의 곡이 이미 있습니다." };
    const aliases = String(input.aliases ?? "")
      .split(",").map((x) => x.trim()).filter((x) => x && x !== title).slice(0, 20);
    const lyrics = String(input.lyrics ?? "").replace(/\r/g, "").trim().slice(0, 20000);

    await prisma.$transaction(async (tx) => {
      await tx.song.update({
        where: { id },
        data: { title, aliases, hymn: intOrNull(input.hymn), note: str(input.note, 300), hasLyrics: !!lyrics, autoLyrics: false },
      });
      if (lyrics) {
        await tx.lyrics.upsert({ where: { songId: id }, create: { songId: id, text: lyrics }, update: { text: lyrics, source: "manual" } });
      } else {
        await tx.lyrics.deleteMany({ where: { songId: id } });
      }
      // 세트 기록에 남은 제목도 새 제목으로 맞춘다
      await tx.setItem.updateMany({ where: { songId: id }, data: { title } });
    });
    refresh();
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("saveSong", e);
    return { ok: false, error: "저장하지 못했습니다. 다시 눌러 주세요." };
  }
}
