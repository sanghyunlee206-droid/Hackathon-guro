const IGNORED = /[\s,·.()]/;

/** 검색 비교용: 공백과 `,·.()`를 지운다 */
export function compact(s: string | null | undefined): string {
  return String(s ?? "").replace(/[\s,·.()]+/g, "");
}

/**
 * compact 기준으로 q와 맞는 부분을 원래 문자열 위치로 돌려준다.
 * 화면에서 <mark>로 감쌀 때 쓴다. 없으면 null.
 */
export function matchRange(text: string, q: string): [number, number] | null {
  if (!q) return null;
  const map: number[] = [];
  let c = "";
  for (let i = 0; i < text.length; i++) {
    if (!IGNORED.test(text[i])) {
      map.push(i);
      c += text[i];
    }
  }
  const k = c.indexOf(q);
  if (k < 0) return null;
  return [map[k], map[k + q.length - 1] + 1];
}

/** 제목이나 다른 표기가 q(compact된 값)를 포함하는가 */
export function titleMatches(title: string, aliases: readonly string[], q: string): boolean {
  if (!q) return true;
  return compact(title).includes(q) || aliases.some((a) => compact(a).includes(q));
}
