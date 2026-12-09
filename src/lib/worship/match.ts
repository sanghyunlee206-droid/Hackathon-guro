import { compact } from "./text";
import type { SongCatalog } from "./types";

/** 제목·다른 표기가 정확히(compact 기준) 같은 곡 id */
export function findSongByTitle(catalog: SongCatalog, title: string): string | null {
  const c = compact(title);
  if (!c) return null;
  for (const [id, s] of Object.entries(catalog)) {
    if (compact(s.title) === c || s.aliases.some((a) => compact(a) === c)) return id;
  }
  return null;
}
