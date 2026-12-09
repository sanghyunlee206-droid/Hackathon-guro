"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { WorshipData } from "@/lib/worship/data";
import { compact } from "@/lib/worship/text";
import { SET_TYPES } from "@/lib/worship/types";
import { buildUsageIndex } from "@/lib/worship/usage";
import { Ctx, type WorshipCtx } from "./context";
import { SetDetail } from "./SetDetail";
import { SetEditor, makeDraft, type Draft } from "./SetEditor";
import { SetList, filterSets } from "./SetList";
import { SongDetail, SongList, songRows, type SongSort } from "./Songs";
import { Btn, Empty, inputCls } from "./ui";

type Tab = "sunday" | "sets" | "songs";
const TABS: { id: Tab; label: string }[] = [
  { id: "sunday", label: "주일예배" },
  { id: "sets", label: "기도회·집회" },
  { id: "songs", label: "곡 라이브러리" },
];

const paneCls = "min-w-0 rounded-xl border border-line bg-surface";
const listPaneCls = `${paneCls} min-[820px]:sticky min-[820px]:top-[76px] min-[820px]:flex min-[820px]:max-h-[calc(100vh-100px)] min-[820px]:flex-col`;
const detailPaneCls = `${paneCls} min-h-[60vh] px-[clamp(16px,3vw,32px)] pb-8 pt-6`;

export function WorshipApp({ catalog, sets, settings }: WorshipData) {
  const [tab, setTab] = useState<Tab>("sunday");
  const [selSet, setSelSet] = useState<string | null>(null);
  const [selSong, setSelSong] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ key: number; draft: Draft } | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [qSets, setQSets] = useState("");
  const [typeFilter, setTypeFilter] = useState("전체");
  const [qSongs, setQSongs] = useState("");
  const [songSort, setSongSort] = useState<SongSort>("count");
  const [onlyNoLyrics, setOnlyNoLyrics] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const draftSeq = useRef(0);

  const index = useMemo(() => buildUsageIndex(sets), [sets]);
  const scope = tab === "sunday" ? "sunday" : "weekday";
  const scoped = useMemo(() => sets.filter((s) => (scope === "sunday" ? s.type === "주일예배" : s.type !== "주일예배")), [sets, scope]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3600);
  }, []);

  const openSet = useCallback(
    (id: string) => {
      const s = sets.find((x) => x.id === id);
      if (!s) return;
      setTab(s.type === "주일예배" ? "sunday" : "sets");
      setSelSet(id);
      setShowDetail(true);
      window.scrollTo(0, 0);
    },
    [sets],
  );
  const openSong = useCallback((id: string) => {
    setTab("songs");
    setSelSong(id);
    setShowDetail(true);
    window.scrollTo(0, 0);
  }, []);

  const ctx: WorshipCtx = useMemo(
    () => ({ catalog, sets, index, settings, toast, openSet, openSong }),
    [catalog, sets, index, settings, toast, openSet, openSong],
  );

  const startDraft = (d: Draft) => {
    setDraft({ key: ++draftSeq.current, draft: d });
    setShowDetail(true);
  };

  // 선택이 없거나 지금 탭 밖이면 가장 최근 세트 (목록은 PC에서만 바로 보이고, 모바일은 목록부터)
  const current = sets.find((s) => s.id === selSet && scoped.includes(s)) ?? scoped[0] ?? null;
  const q = compact(qSets);
  const list = filterSets(sets, scoped, q, scope === "sunday" ? "전체" : typeFilter, catalog);
  const presentTypes = SET_TYPES.filter((t) => t !== "주일예배" && scoped.some((s) => s.type === t));

  const qs = compact(qSongs);
  const rows = useMemo(() => songRows(catalog, index, qs, songSort, onlyNoLyrics), [catalog, index, qs, songSort, onlyNoLyrics]);
  const song = (selSong && catalog[selSong]) || null;
  const titles = useMemo(() => Object.values(catalog).map((s) => s.title).sort((a, b) => a.localeCompare(b, "ko")), [catalog]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setShowDetail(false);
    setTypeFilter("전체");
    window.scrollTo(0, 0);
  };

  return (
    <Ctx value={ctx}>
      <header className="sticky top-0 z-[5] bg-[linear-gradient(100deg,var(--color-band)_0%,var(--color-band-2)_100%)] text-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-5 px-4 py-3">
          <div className="mr-auto flex flex-col leading-tight">
            <b className="text-[17px] tracking-[-.01em]">찬양 세트리스트</b>
            <span className="text-xs text-band-muted">
              세트 {sets.length}개 · 곡 {Object.keys(catalog).length}곡
            </span>
          </div>
          <nav className="flex gap-1" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => switchTab(t.id)}
                className="cursor-pointer rounded-lg px-3 py-2 font-semibold text-band-muted hover:text-white aria-selected:bg-white/20 aria-selected:text-white"
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pb-10 pt-5">
        {tab !== "songs" ? (
          <section className="grid items-start gap-5 min-[820px]:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
            <aside className={`${listPaneCls} ${showDetail ? "max-[819px]:hidden" : ""}`}>
              <div className="flex flex-col gap-2.5 border-b border-line p-3.5">
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputCls} flex-1`}
                    type="search"
                    value={qSets}
                    onChange={(e) => setQSets(e.target.value)}
                    placeholder="곡 제목·날짜·메모 검색 (주일·기도회 모두)"
                    aria-label="세트 검색"
                  />
                  <Btn variant="primary" size="sm" onClick={() => startDraft(makeDraft("new", scope, catalog))}>
                    새 세트
                  </Btn>
                </div>
                {scope === "weekday" && presentTypes.length > 1 && !q && (
                  <div className="flex flex-wrap gap-1.5">
                    {["전체", ...presentTypes].map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={typeFilter === t}
                        onClick={() => setTypeFilter(t)}
                        className="cursor-pointer rounded-full border border-line bg-surface px-2.5 py-1 text-[13px] text-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-auto">
                <SetList list={list} q={q} emptyPool={!scoped.length && !q} selected={draft ? null : current?.id ?? null} onSelect={openSet} />
              </div>
            </aside>
            <article className={`${detailPaneCls} ${showDetail ? "" : "max-[819px]:hidden"}`}>
              {draft ? (
                <SetEditor
                  key={draft.key}
                  initial={draft.draft}
                  onCancel={() => setDraft(null)}
                  onDone={(id) => {
                    setDraft(null);
                    if (id) {
                      setSelSet(id);
                      const t = draft.draft.type;
                      setTab(t === "주일예배" ? "sunday" : "sets");
                    } else setSelSet(null);
                  }}
                />
              ) : current ? (
                <SetDetail
                  key={current.id}
                  set={current}
                  onBack={() => setShowDetail(false)}
                  onEdit={() => startDraft(makeDraft("edit", scope, catalog, current))}
                  onCopyAsNew={() => startDraft(makeDraft("copy", scope, catalog, current))}
                />
              ) : (
                <Empty title="세트를 고르세요">왼쪽 목록에서 날짜를 누르면 곡 순서와 키, 직전 사용일이 보입니다.</Empty>
              )}
            </article>
          </section>
        ) : (
          <section className="grid items-start gap-5 min-[820px]:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
            <aside className={`${listPaneCls} ${showDetail ? "max-[819px]:hidden" : ""}`}>
              <div className="flex flex-col gap-2.5 border-b border-line p-3.5">
                <input
                  className={inputCls}
                  type="search"
                  value={qSongs}
                  onChange={(e) => setQSongs(e.target.value)}
                  placeholder="곡 제목 검색"
                  aria-label="곡 검색"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[12.5px] font-semibold text-muted" htmlFor="song-sort">
                    정렬
                  </label>
                  <select id="song-sort" className={`${inputCls} w-auto!`} value={songSort} onChange={(e) => setSongSort(e.target.value as SongSort)}>
                    <option value="count">많이 부른 순</option>
                    <option value="recent">최근에 부른 순</option>
                    <option value="stale">오래 안 부른 순</option>
                    <option value="name">가나다순</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-[13px]">
                    <input type="checkbox" checked={onlyNoLyrics} onChange={(e) => setOnlyNoLyrics(e.target.checked)} /> 가사 없는 곡만
                  </label>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto">
                <SongList rows={rows} q={qs} selected={selSong} onSelect={openSong} />
              </div>
            </aside>
            <article className={`${detailPaneCls} ${showDetail ? "" : "max-[819px]:hidden"}`}>
              {song ? (
                <SongDetail key={song.id} song={song} onBack={() => setShowDetail(false)} />
              ) : (
                <Empty title="곡을 고르세요">부른 횟수, 마지막으로 부른 날, 주로 쓴 키를 보고 가사를 입력할 수 있습니다.</Empty>
              )}
            </article>
          </section>
        )}
      </main>

      <datalist id="song-titles">
        {titles.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-20 max-w-[calc(100%-32px)] -translate-x-1/2 rounded-[10px] bg-ink px-4 py-2.5 text-sm text-surface"
        >
          {toastMsg}
        </div>
      )}
    </Ctx>
  );
}
