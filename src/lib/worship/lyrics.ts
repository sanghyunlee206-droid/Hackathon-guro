export interface LyricSection {
  name: string;
  blocks: string[][];
}

/**
 * 가사 텍스트 → 구역.
 * - `[후렴]`처럼 대괄호만 있는 줄은 구역 이름
 * - 빈 줄은 블록(슬라이드 묶음)을 끊는다
 */
export function parseLyrics(text: string): LyricSection[] {
  const sections: LyricSection[] = [];
  let cur: LyricSection | null = null;
  for (const raw of String(text ?? "").replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const m = line.match(/^\[(.+)\]$/);
    if (m) {
      cur = { name: m[1].trim(), blocks: [[]] };
      sections.push(cur);
      continue;
    }
    if (!cur) {
      cur = { name: "", blocks: [[]] };
      sections.push(cur);
    }
    const last = cur.blocks[cur.blocks.length - 1];
    if (!line) {
      if (last.length) cur.blocks.push([]);
      continue;
    }
    last.push(line);
  }
  for (const s of sections) s.blocks = s.blocks.filter((b) => b.length);
  return sections.filter((s) => s.blocks.length);
}

/**
 * 슬라이드 텍스트 목록. 블록마다 perSlide줄씩 끊는다.
 * chorusOnly면 이름에 "후렴"/"chorus"가 있는 구역만 (없으면 전체).
 */
export function lyricSlides(text: string, chorusOnly: boolean, perSlide: number): string[] {
  let secs = parseLyrics(text);
  if (chorusOnly) {
    const ch = secs.filter((s) => /후렴|chorus/i.test(s.name));
    if (ch.length) secs = ch;
  }
  const n = Math.max(1, Math.floor(perSlide) || 2);
  const out: string[] = [];
  for (const s of secs) for (const b of s.blocks) for (let i = 0; i < b.length; i += n) out.push(b.slice(i, i + n).join("\n"));
  return out;
}
