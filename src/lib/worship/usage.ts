import type { SetItemData, WorshipSetData } from "./types";

export interface Use {
  date: string;
  setId: string;
  key: string;
}

/** 예비곡과 메모에 "안 함"이 있는 곡은 부른 횟수에 넣지 않는다 */
export function counted(it: Pick<SetItemData, "group" | "notes">): boolean {
  return it.group !== "예비곡" && !it.notes.some((n) => /안 ?함/.test(n));
}

/** 날짜 내림차순 정렬 (같은 날이면 id 내림차순) */
export function sortSetsDesc<T extends Pick<WorshipSetData, "date" | "id">>(sets: T[]): T[] {
  return [...sets].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1));
}

/** songId → 부른 기록 (최신순) */
export function buildUsageIndex(sets: readonly WorshipSetData[]): Map<string, Use[]> {
  const uses = new Map<string, Use[]>();
  for (const s of sets) {
    for (const it of s.items) {
      if (!it.songId || !counted(it)) continue;
      let list = uses.get(it.songId);
      if (!list) uses.set(it.songId, (list = []));
      list.push({ date: s.date, setId: s.id, key: it.key });
    }
  }
  for (const list of uses.values()) list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return uses;
}

/** beforeDate 이전에 마지막으로 부른 기록 (excludeSetId 세트는 제외) */
export function prevUse(index: Map<string, Use[]>, songId: string, beforeDate: string, excludeSetId?: string): Use | null {
  return (index.get(songId) ?? []).find((u) => u.date < beforeDate && u.setId !== excludeSetId) ?? null;
}

/** 자주 쓴 키 순서 */
export function topKeys(index: Map<string, Use[]>, songId: string): string[] {
  const c = new Map<string, number>();
  for (const u of index.get(songId) ?? []) if (u.key) c.set(u.key, (c.get(u.key) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
}
