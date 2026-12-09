const DOW = ["일", "월", "화", "수", "목", "금", "토"];

const parse = (iso: string) => new Date(iso + "T00:00:00");
const toISO = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/** 2026.12.07 (일) */
export function fmtDate(iso: string): string {
  return `${iso.slice(0, 4)}.${iso.slice(5, 7)}.${iso.slice(8, 10)} (${DOW[parse(iso).getDay()]})`;
}

/** 12.07 일 */
export function shortDate(iso: string): string {
  return `${iso.slice(5, 7)}.${iso.slice(8, 10)} ${DOW[parse(iso).getDay()]}`;
}

/** 26.12.07 */
export function dotDate(iso: string): string {
  return iso.slice(2).replace(/-/g, ".");
}

/** 261207 (파일명·공유 텍스트용) */
export function yymmdd(iso: string): string {
  return iso.slice(2).replace(/-/g, "");
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
}

export function todayISO(): string {
  return toISO(new Date());
}

export function nextSunday(from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return toISO(d);
}

export function nextThursday(from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + ((4 - d.getDay() + 7) % 7));
  return toISO(d);
}

export function isISODate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s).getTime());
}
