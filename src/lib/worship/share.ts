import { yymmdd } from "./dates";
import { keyLabel } from "./keys";
import { AFTER_GROUPS, songTitle, type SongCatalog, type WorshipSetData } from "./types";

/**
 * 카톡 공유용 찬양순서 텍스트.
 * - 예비곡은 넣지 않는다.
 * - 말씀 후 찬양·파송곡은 빈 줄 + 묶음 이름 줄 뒤에 번호를 1부터 다시 매긴다.
 */
export function shareText(set: Pick<WorshipSetData, "date" | "type" | "items">, catalog: SongCatalog): string {
  const lines = [`${yymmdd(set.date)} ${set.type} 찬양순서`, ""];
  let n = 0;
  let gn = 0;
  let cur: string | null = null;
  let hasAfter = false;

  for (const it of set.items) {
    if (it.group === "예비곡") continue;
    const key = keyLabel(it.key);
    const hymn = it.hymn ?? (it.songId ? catalog[it.songId]?.hymn : null);
    const line = `${songTitle(catalog, it.songId, it.title)}${key ? " " + key : ""}${it.chorus ? " (후렴)" : ""}${hymn ? ` (찬 ${hymn})` : ""}`;

    if (AFTER_GROUPS.has(it.group)) {
      if (cur !== it.group) {
        lines.push("", it.group);
        cur = it.group;
        gn = 0;
        hasAfter = true;
      }
      lines.push(`${++gn}. ${line}`);
      continue;
    }
    lines.push(`${++n}. ${line}`);
  }
  if (!n && !hasAfter) lines.push("(곡 없음)");
  return lines.join("\n");
}
