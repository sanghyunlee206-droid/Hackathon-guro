import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBackup } from "./backup";
import { keyFlow, keyLabel, keyOf } from "./keys";
import { lyricSlides } from "./lyrics";
import { shareText } from "./share";
import { buildSubtitlePptx, subtitleFileName } from "./subtitles";
import { compact, matchRange } from "./text";
import type { SetItemData, SongCatalog, WorshipSetData } from "./types";
import { buildUsageIndex, prevUse, topKeys } from "./usage";

const item = (p: Partial<SetItemData> & { title: string }): SetItemData => ({
  songId: null, key: "", group: "본 세트", chorus: false, notes: [], hymn: null, mark: null, ...p,
});
const catalog: SongCatalog = {
  s1: { id: "s1", title: "주님의 선하심", aliases: [], hymn: null, tempo: null, note: "", hasLyrics: true, autoLyrics: false },
  s2: { id: "s2", title: "나 같은 죄인 살리신", aliases: ["어메이징 그레이스"], hymn: 305, tempo: null, note: "", hasLyrics: false, autoLyrics: false },
};
const sunday: WorshipSetData = {
  id: "2026-12-13", date: "2026-12-13", type: "주일예배", label: "",
  items: [
    item({ title: "주님의 선하심", songId: "s1", key: "G" }),
    item({ title: "은혜", key: "E→F", chorus: true }),
    item({ title: "나 같은 죄인 살리신", songId: "s2", key: "D", group: "말씀 후 찬양" }),
    item({ title: "예비", key: "A", group: "예비곡" }),
    item({ title: "파송", key: "C", group: "파송곡" }),
  ],
};

test("카톡 공유 텍스트: 예비곡 제외, 말씀 후 찬양·파송곡 번호 다시 매김, 찬송가 장", () => {
  assert.equal(
    shareText(sunday, catalog),
    [
      "261213 주일예배 찬양순서", "",
      "1. 주님의 선하심 G",
      "2. 은혜 E - F (후렴)",
      "", "말씀 후 찬양",
      "1. 나 같은 죄인 살리신 D (찬 305)",
      "", "파송곡",
      "1. 파송 C",
    ].join("\n"),
  );
  assert.equal(shareText({ ...sunday, items: [] }, catalog), "261213 주일예배 찬양순서\n\n(곡 없음)");
});

test("키 흐름: 말씀 후 찬양·파송곡 제외, 키 변경 펼침", () => {
  assert.deepEqual(keyFlow(sunday.items), ["G", "E", "F", "A"]);
  assert.equal(keyLabel("E→F"), "E - F");
  assert.equal(keyOf("c#"), keyOf("Db"));
});

test("가사 → 슬라이드: 2줄씩, 빈 줄에서 끊기, 후렴만", () => {
  const lyr = "[1절]\n가\n나\n다\n\n라\n\n[후렴]\n마\n바";
  assert.deepEqual(lyricSlides(lyr, false, 2), ["가\n나", "다", "라", "마\n바"]);
  assert.deepEqual(lyricSlides(lyr, true, 2), ["마\n바"]);
  assert.deepEqual(lyricSlides("가\n나\n다", true, 2), ["가\n나", "다"]); // 후렴 구역 없으면 전체
});

test("검색: 공백·구두점 무시하고 원래 위치 반환", () => {
  assert.equal(compact("주님의 선하심 (G)"), "주님의선하심G");
  assert.deepEqual(matchRange("주님의 선하심", "의선"), [2, 5]);
  assert.equal(matchRange("주님의 선하심", "없음"), null);
});

test("사용 기록: 예비곡·'안 함' 제외, 직전 사용, 자주 쓴 키", () => {
  const older: WorshipSetData = {
    id: "2026-11-29", date: "2026-11-29", type: "주일예배", label: "",
    items: [item({ title: "주님의 선하심", songId: "s1", key: "G" }), item({ title: "나 같은 죄인 살리신", songId: "s2", key: "D", notes: ["안 함"] })],
  };
  const idx = buildUsageIndex([sunday, older]);
  assert.equal(idx.get("s1")?.length, 2);
  assert.equal(idx.get("s2")?.length, 1);
  assert.equal(prevUse(idx, "s1", "2026-12-13", "2026-12-13")?.date, "2026-11-29");
  assert.deepEqual(topKeys(idx, "s1"), ["G"]);
});

test("백업 JSON 파싱: 없는 곡 연결 해제, 잘못된 날짜 건너뜀, hasLyrics 보정", () => {
  const b = parseBackup({
    exportedAt: "2026-12-08T00:00:00Z",
    songs: { s1: { title: "주님의 선하심", aliases: [], hasLyrics: false }, s9: { title: "" } },
    lyrics: { s1: "가\n나", zz: "고아 가사" },
    sets: [
      { id: "2026-12-07", date: "2026-12-07", type: "주일예배", items: [{ title: "주님의 선하심", songId: "s1", key: "G" }, { title: "없는 곡", songId: "sX" }] },
      { id: "bad", date: "12/7", type: "주일예배", items: [] },
    ],
    settings: { lines: 2 },
  });
  assert.equal(Object.keys(b.songs).length, 1);
  assert.equal(b.songs.s1.hasLyrics, true);
  assert.equal(b.sets.length, 1);
  assert.equal(b.sets[0].items[1].songId, null);
  assert.equal(b.sets[0].items[1].title, "없는 곡");
  assert.ok(b.warnings.length >= 3);
});

test("자막 PPT: 파일명, 가사 없는 곡 표시, 슬라이드 수", async () => {
  assert.equal(subtitleFileName({ date: "2026-12-10", type: "찾아가는 목요기도회" }), "261210_찾아가는목요기도회_찬양자막.pptx");
  const lyrics: Record<string, string> = { s1: "가\n나\n다" };
  const r = await buildSubtitlePptx(sunday, catalog, async (id) => lyrics[id] ?? "");
  assert.equal(r.fileName, "261213_주일예배_찬양자막.pptx");
  assert.deepEqual(r.missing, ["은혜", "나 같은 죄인 살리신", "파송"]);
  // 빈1 + (s1: 2장+빈) + (은혜 ○○○+빈) + (s2 ○○○+빈) + (파송 ○○○+빈) = 1+3+2+2+2 = 10장 (예비곡 제외)
  const buf = Buffer.from(await r.blob.arrayBuffer()).toString("latin1");
  const slides = new Set(buf.match(/ppt\/slides\/slide\d+\.xml/g));
  assert.equal(slides.size, 10);
});
