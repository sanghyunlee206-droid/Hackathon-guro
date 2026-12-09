"use client";

import { createContext, useContext } from "react";
import type { SubtitleSettings } from "@/lib/worship/subtitles";
import type { SongCatalog, WorshipSetData } from "@/lib/worship/types";
import type { Use } from "@/lib/worship/usage";

export interface WorshipCtx {
  catalog: SongCatalog;
  sets: WorshipSetData[];
  index: Map<string, Use[]>;
  settings: SubtitleSettings;
  toast: (msg: string) => void;
  openSet: (id: string) => void;
  openSong: (id: string) => void;
}

export const Ctx = createContext<WorshipCtx | null>(null);

export function useWorship(): WorshipCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("WorshipApp 안에서만 쓸 수 있습니다.");
  return c;
}

/** 가사 조회 (Route Handler). 한 번 받은 가사는 저장하기 전까지 다시 받지 않는다. */
const lyricsCache = new Map<string, string>();

export async function fetchLyrics(ids: string[]): Promise<Record<string, string>> {
  const need = [...new Set(ids)].filter((id) => !lyricsCache.has(id));
  if (need.length) {
    const r = await fetch(`/api/lyrics?ids=${encodeURIComponent(need.join(","))}`, { cache: "no-store" });
    if (!r.ok) throw new Error("가사를 불러오지 못했습니다.");
    const got = (await r.json()) as Record<string, string>;
    for (const id of need) lyricsCache.set(id, got[id] ?? "");
  }
  return Object.fromEntries(ids.map((id) => [id, lyricsCache.get(id) ?? ""]));
}

export function setCachedLyrics(id: string, text: string) {
  lyricsCache.set(id, text);
}
