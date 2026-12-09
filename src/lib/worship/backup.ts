// 원본 아티팩트 「백업」 버튼이 만드는 YYMMDD_찬양세트리스트_데이터.json 읽기
import { isISODate } from "./dates";
import {
  GROUPS,
  SET_TYPES,
  type Group,
  type SetItemData,
  type SetType,
  type SongCatalog,
  type SongInfo,
  type WorshipSetData,
} from "./types";

export interface ParsedBackup {
  exportedAt: string | null;
  songs: SongCatalog;
  sets: WorshipSetData[];
  /** songId → 가사 */
  lyrics: Record<string, string>;
  settings: Record<string, unknown> | null;
  /** 건너뛰거나 고친 항목 */
  warnings: string[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const int = (v: unknown) => {
  const n = typeof v === "number" ? v : parseInt(str(v), 10);
  return Number.isFinite(n) ? n : null;
};
const strList = (v: unknown) => (Array.isArray(v) ? v.map(str).map((s) => s.trim()).filter(Boolean) : []);

export function parseBackup(raw: unknown): ParsedBackup {
  if (!isObj(raw) || !isObj(raw.songs) || !Array.isArray(raw.sets)) {
    throw new Error("찬양세트리스트 백업 JSON 형식이 아닙니다 (songs, sets가 없음).");
  }
  const warnings: string[] = [];

  const songs: SongCatalog = {};
  for (const [id, v] of Object.entries(raw.songs)) {
    if (!isObj(v) || !str(v.title).trim()) {
      warnings.push(`제목 없는 곡 건너뜀: ${id}`);
      continue;
    }
    const tempo = v.tempo === "fast" || v.tempo === "slow" ? v.tempo : null;
    const song: SongInfo = {
      id,
      title: str(v.title).trim(),
      aliases: strList(v.aliases),
      hymn: int(v.hymn),
      tempo,
      note: str(v.note),
      hasLyrics: !!v.hasLyrics,
      autoLyrics: !!v.autoLyrics,
    };
    songs[id] = song;
  }

  const lyrics: Record<string, string> = {};
  if (isObj(raw.lyrics)) {
    for (const [id, t] of Object.entries(raw.lyrics)) {
      const text = str(t).replace(/\r/g, "").trim();
      if (!text) continue;
      if (!songs[id]) {
        warnings.push(`곡 없는 가사 건너뜀: ${id}`);
        continue;
      }
      lyrics[id] = text;
    }
  }
  // hasLyrics는 실제 가사 유무로 맞춘다
  for (const s of Object.values(songs)) s.hasLyrics = !!lyrics[s.id];

  const sets: WorshipSetData[] = [];
  const seen = new Set<string>();
  for (const v of raw.sets) {
    if (!isObj(v)) continue;
    const id = str(v.id);
    const date = str(v.date);
    if (!id || !isISODate(date)) {
      warnings.push(`날짜가 잘못된 세트 건너뜀: ${id || "(id 없음)"} ${date}`);
      continue;
    }
    if (seen.has(id)) {
      warnings.push(`중복 세트 id 건너뜀: ${id}`);
      continue;
    }
    seen.add(id);
    let type = str(v.type) as SetType;
    if (!SET_TYPES.includes(type)) {
      warnings.push(`세트 ${id}: 알 수 없는 구분 "${type}" → 기타`);
      type = "기타";
    }
    const items: SetItemData[] = [];
    for (const iv of Array.isArray(v.items) ? v.items : []) {
      if (!isObj(iv)) continue;
      let songId = str(iv.songId) || null;
      if (songId && !songs[songId]) {
        warnings.push(`세트 ${id}: 라이브러리에 없는 곡 ${songId} → 연결 해제`);
        songId = null;
      }
      const title = (songId && songs[songId].title) || str(iv.title).trim();
      if (!title) continue;
      let group = (str(iv.group) || "본 세트") as Group;
      if (!GROUPS.includes(group)) group = "본 세트";
      items.push({
        title,
        songId,
        key: str(iv.key).trim(),
        group,
        chorus: !!iv.chorus,
        notes: strList(iv.notes),
        hymn: int(iv.hymn),
        mark: str(iv.mark) || null,
      });
    }
    sets.push({ id, date, type, label: str(v.label).trim(), items });
  }

  return {
    exportedAt: str(raw.exportedAt) || null,
    songs,
    sets,
    lyrics,
    settings: isObj(raw.settings) ? raw.settings : null,
    warnings,
  };
}
