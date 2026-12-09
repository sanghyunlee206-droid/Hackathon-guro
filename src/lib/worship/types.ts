export const SET_TYPES = ["목요기도회", "주일예배", "얼라인먼트", "찾아가는 목요기도회", "기타"] as const;
export type SetType = (typeof SET_TYPES)[number];

/** 세트 안 묶음 순서: 본 세트 → 추가 → 말씀 후 찬양 → 파송곡 → 예비곡 */
export const GROUPS = ["본 세트", "추가", "말씀 후 찬양", "파송곡", "예비곡"] as const;
export type Group = (typeof GROUPS)[number];

/** 말씀 뒤에 오는 묶음: 키 흐름에서 빼고, 공유 텍스트에서 따로 번호를 매긴다 */
export const AFTER_GROUPS: ReadonlySet<string> = new Set(["말씀 후 찬양", "파송곡"]);

export function groupRank(g: string | null | undefined): number {
  const i = (GROUPS as readonly string[]).indexOf(g || "본 세트");
  return i < 0 ? 0 : i;
}

export interface SongInfo {
  id: string;
  title: string;
  aliases: string[];
  hymn: number | null;
  tempo: "fast" | "slow" | null;
  note: string;
  hasLyrics: boolean;
  autoLyrics: boolean;
}

export interface SetItemData {
  title: string;
  songId: string | null;
  /** "E" 또는 키 변경 "E→F" */
  key: string;
  group: Group;
  chorus: boolean;
  notes: string[];
  hymn: number | null;
  mark: string | null;
}

export interface WorshipSetData {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  type: SetType;
  label: string;
  items: SetItemData[];
}

export type SongCatalog = Record<string, SongInfo>;

/** 묶음마다 번호를 1부터 다시 매기고, 묶음이 바뀌는 곳에 header를 단다 */
export function numberItems<T extends { group: string }>(items: readonly T[]): { item: T; num: number; header: string | null }[] {
  let grp = "본 세트";
  let num = 0;
  return items.map((item) => {
    const header = item.group !== grp ? item.group : null;
    if (header) {
      grp = item.group;
      num = 0;
    }
    return { item, num: ++num, header };
  });
}

export function songTitle(catalog: SongCatalog, id: string | null | undefined, fallback?: string): string {
  return (id && catalog[id]?.title) || fallback || "(알 수 없는 곡)";
}
