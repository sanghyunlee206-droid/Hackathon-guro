import "server-only";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SUBTITLE_SETTINGS, type SubtitleSettings } from "./subtitles";
import type { Group, SetType, SongCatalog, SongInfo, WorshipSetData } from "./types";
import { sortSetsDesc } from "./usage";

export interface WorshipData {
  catalog: SongCatalog;
  sets: WorshipSetData[];
  settings: SubtitleSettings;
}

export function toSongInfo(s: {
  id: string; title: string; aliases: string[]; hymn: number | null; tempo: string | null;
  note: string; hasLyrics: boolean; autoLyrics: boolean;
}): SongInfo {
  return {
    id: s.id, title: s.title, aliases: s.aliases, hymn: s.hymn,
    tempo: s.tempo === "fast" || s.tempo === "slow" ? s.tempo : null,
    note: s.note, hasLyrics: s.hasLyrics, autoLyrics: s.autoLyrics,
  };
}

/** 저장된 설정을 기본값 위에 덮되, 아는 키·맞는 타입만 받는다 */
export function coerceSettings(v: unknown): SubtitleSettings {
  const out = { ...DEFAULT_SUBTITLE_SETTINGS };
  if (typeof v !== "object" || v === null) return out;
  const src = v as Record<string, unknown>;
  for (const k of Object.keys(out) as (keyof SubtitleSettings)[]) {
    const d = out[k];
    const x = src[k];
    if (typeof x === typeof d) (out as Record<string, unknown>)[k] = x;
  }
  if (out.layout !== "full") out.layout = "lower";
  return out;
}

export async function loadWorshipData(): Promise<WorshipData> {
  const [songs, sets, setting] = await Promise.all([
    prisma.song.findMany(),
    prisma.worshipSet.findMany({ include: { items: { orderBy: { position: "asc" } } } }),
    prisma.setting.findUnique({ where: { key: "ppt" } }),
  ]);
  const catalog: SongCatalog = {};
  for (const s of songs) catalog[s.id] = toSongInfo(s);
  return {
    catalog,
    sets: sortSetsDesc(
      sets.map((s) => ({
        id: s.id, date: s.date, type: s.type as SetType, label: s.label,
        items: s.items.map((i) => ({
          title: i.title, songId: i.songId, key: i.key, group: i.group as Group, chorus: i.chorus,
          notes: i.notes, hymn: i.hymn, mark: i.mark,
        })),
      })),
    ),
    settings: coerceSettings(setting?.value),
  };
}
