import { AFTER_GROUPS, type SetItemData } from "./types";

/** "bb" → "Bb", " e " → "E" */
export function normKey(k: string | null | undefined): string {
  const s = String(k ?? "").trim();
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "";
}

/** "E→F" → ["E", "F"] */
export function keyParts(k: string | null | undefined): string[] {
  return String(k ?? "")
    .split("→")
    .map(normKey)
    .filter(Boolean);
}

/** 공유 텍스트용 표기: "E→F" → "E - F" */
export function keyLabel(k: string | null | undefined): string {
  return String(k ?? "")
    .split("→")
    .map((x) => x.trim())
    .filter(Boolean)
    .join(" - ");
}

/** 세트의 키 흐름 (말씀 후 찬양·파송곡 제외, 연속 중복 제거) */
export function keyFlow(items: readonly Pick<SetItemData, "key" | "group">[]): string[] {
  const seq: string[] = [];
  for (const it of items) {
    if (!it.key || AFTER_GROUPS.has(it.group)) continue;
    for (const k of it.key.split("→").map((x) => x.trim()).filter(Boolean)) {
      if (seq[seq.length - 1] !== k) seq.push(k);
    }
  }
  return seq;
}

const ENHARMONIC: Record<string, string> = { "C#": "DB", "D#": "EB", "F#": "GB", "G#": "AB", "A#": "BB" };

/** 키 비교용: 첫 키만, 대소문자·딴이름음(C#=Db)은 같게 본다 */
export function keyOf(k: string | null | undefined): string {
  const u = String(k ?? "")
    .split(/→|-/)[0]
    .trim()
    .toUpperCase();
  return ENHARMONIC[u] || u;
}

export const KEY_ORDER = ["C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"];
