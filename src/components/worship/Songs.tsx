"use client";

import { useEffect, useState, useTransition } from "react";
import { saveSong } from "@/app/actions";
import { daysBetween, dotDate, todayISO } from "@/lib/worship/dates";
import { lyricSlides } from "@/lib/worship/lyrics";
import { titleMatches } from "@/lib/worship/text";
import type { SongInfo } from "@/lib/worship/types";
import { topKeys, type Use } from "@/lib/worship/usage";
import { fetchLyrics, setCachedLyrics, useWorship } from "./context";
import { Btn, Callout, Empty, Highlight, inputCls, labelCls } from "./ui";

export type SongSort = "count" | "recent" | "stale" | "name";

export function songRows(catalog: Record<string, SongInfo>, index: Map<string, Use[]>, q: string, sort: SongSort, onlyNoLyrics: boolean) {
  let rows = Object.values(catalog).map((s) => ({ s, uses: index.get(s.id) ?? [] }));
  if (q) rows = rows.filter((r) => titleMatches(r.s.title, r.s.aliases, q));
  if (onlyNoLyrics) rows = rows.filter((r) => !r.s.hasLyrics);
  const last = (r: (typeof rows)[number]) => r.uses[0]?.date ?? "0000";
  const byName = (a: (typeof rows)[number], b: (typeof rows)[number]) => a.s.title.localeCompare(b.s.title, "ko");
  if (sort === "count") rows.sort((a, b) => b.uses.length - a.uses.length || byName(a, b));
  if (sort === "recent") rows.sort((a, b) => (last(b) < last(a) ? -1 : last(b) > last(a) ? 1 : 0));
  if (sort === "stale") rows.sort((a, b) => (last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0));
  if (sort === "name") rows.sort(byName);
  return rows;
}

export function SongList({ rows, q, selected, onSelect }: { rows: ReturnType<typeof songRows>; q: string; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <>
      <div className="sticky top-0 z-[1] border-b border-line bg-surface px-3.5 pb-1.5 pt-2.5 font-mono text-xs tracking-[.08em] text-accent">
        {rows.length}곡 · 횟수 · 마지막
      </div>
      {!rows.length && <Empty title="해당하는 곡이 없습니다" />}
      {rows.map(({ s, uses }) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onSelect(s.id)}
          aria-current={selected === s.id}
          className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_44px_86px] items-center gap-2.5 border-b border-line px-3.5 py-2.5 text-left hover:bg-surface-2 aria-[current=true]:bg-chip aria-[current=true]:shadow-[inset_3px_0_0_var(--color-accent)]"
        >
          <span className="truncate text-[14.5px] font-semibold">
            <Highlight text={s.title} q={q} />
            {s.hasLyrics && <span title="가사 있음" className="ml-1.5 inline-block size-[7px] rounded-full bg-teal align-middle" />}
          </span>
          <span className="text-right font-mono text-[13px] tabular-nums">{uses.length}</span>
          <span className="text-right font-mono text-xs tabular-nums text-muted">{uses[0] ? dotDate(uses[0].date) : "—"}</span>
        </button>
      ))}
    </>
  );
}

export function SlidePreview({ text, title, chorusOnly = false }: { text: string; title: string; chorusOnly?: boolean }) {
  const { settings } = useWorship();
  const slides = lyricSlides(text, chorusOnly, settings.lines);
  return (
    <div>
      <p className="mt-2.5 text-[13px] text-muted">
        자막 {slides.length}장 (슬라이드당 {settings.lines}줄)
      </p>
      <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2.5">
        {slides.map((t, i) =>
          settings.layout === "full" ? (
            <div
              key={i}
              className="flex aspect-video items-center justify-center whitespace-pre-line rounded-md border border-line p-[6%] text-center text-[13px] font-bold"
              style={{ background: settings.bg, color: settings.text }}
            >
              {t}
            </div>
          ) : (
            <div key={i} className="lt-slide" style={{ background: settings.chroma }}>
              <div className="lt-tab">{title}</div>
              <div className="lt-body" style={{ color: settings.text }}>
                {t}
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function useLyrics(id: string, version: number) {
  const [state, setState] = useState<{ id: string; text: string | null; error: boolean }>({ id, text: null, error: false });
  useEffect(() => {
    let alive = true;
    fetchLyrics([id])
      .then((r) => alive && setState({ id, text: r[id] ?? "", error: false }))
      .catch(() => alive && setState({ id, text: null, error: true }));
    return () => {
      alive = false;
    };
  }, [id, version]);
  return state.id === id ? state : { id, text: null, error: false };
}

export function SongDetail({ song, onBack }: { song: SongInfo; onBack: () => void }) {
  const { index, openSet } = useWorship();
  const [editing, setEditing] = useState(false);
  const [version, setVersion] = useState(0);
  const lyr = useLyrics(song.id, version);
  const uses = index.get(song.id) ?? [];
  const keys = topKeys(index, song.id);
  const gap = uses[0] ? daysBetween(uses[0].date, todayISO()) : null;

  if (editing && lyr.text !== null) {
    return (
      <SongEditor
        key={song.id}
        song={song}
        lyrics={lyr.text}
        onDone={(saved) => {
          setEditing(false);
          if (saved) setVersion((v) => v + 1);
        }}
      />
    );
  }

  return (
    <div>
      <Btn variant="ghost" className="mb-2 min-[820px]:hidden" onClick={onBack}>
        ← 목록
      </Btn>
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
        {song.hymn && <span className="rounded-full bg-chip px-[7px] text-[11.5px]">찬송가 {song.hymn}장</span>}
        {song.aliases.length > 0 && <span>다른 표기: {song.aliases.join(", ")}</span>}
      </div>
      <h2 className="mb-1 mt-1.5 text-[clamp(22px,2.6vw,28px)] font-bold leading-tight tracking-[-.02em]">{song.title}</h2>
      {song.note && (
        <Callout>
          <b className="text-ink">확인 필요 </b>
          {song.note}
        </Callout>
      )}

      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2.5">
        <Stat value={String(uses.length)} label="부른 횟수" color="border-t-accent" />
        <Stat value={uses[0] ? dotDate(uses[0].date) : "—"} label={gap != null ? `마지막 · ${Math.round(gap / 7)}주 전` : "아직 안 부름"} color="border-t-teal" />
        <Stat value={keys.slice(0, 2).join(" / ") || "—"} label="주로 쓴 키" color="border-t-gold" />
      </div>

      {uses.length > 0 && (
        <>
          <h3 className="mb-2 mt-6 text-sm font-semibold tracking-[.02em] text-muted">부른 날</h3>
          <div className="flex flex-wrap gap-1.5">
            {uses.map((u) => (
              <button
                key={u.setId}
                type="button"
                onClick={() => openSet(u.setId)}
                className="cursor-pointer rounded-md border border-line bg-surface px-2 py-[3px] font-mono text-xs hover:bg-surface-2"
              >
                {dotDate(u.date)}
                {u.key ? " " + u.key : ""}
              </button>
            ))}
          </div>
        </>
      )}

      <h3 className="mb-2 mt-6 text-sm font-semibold tracking-[.02em] text-muted">가사</h3>
      {song.autoLyrics && (
        <Callout tone="warn">악보에서 자동으로 읽은 가사입니다. ○ 표시와 줄바꿈을 확인한 뒤 “가사·정보 편집”에서 저장하면 이 표시가 사라집니다.</Callout>
      )}
      {lyr.error ? (
        <p className="text-[13px] text-warn">가사를 불러오지 못했습니다.</p>
      ) : lyr.text === null ? (
        <p className="text-[13px] text-muted">가사를 불러오는 중…</p>
      ) : lyr.text.trim() ? (
        <SlidePreview text={lyr.text} title={song.title} />
      ) : (
        <p className="text-[13px] text-muted">아직 가사가 없습니다. 직접 입력하거나 붙여넣어 주세요.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn variant="primary" disabled={lyr.text === null} onClick={() => setEditing(true)}>
          {song.hasLyrics ? "가사·정보 편집" : "가사 입력"}
        </Btn>
      </div>
    </div>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div className={`rounded-[10px] border border-t-[3px] border-line px-3 py-2.5 ${color}`}>
      <b className="block font-mono text-xl tabular-nums">{value}</b>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

const LYRICS_PLACEHOLDER = `[1절]
첫째 줄
둘째 줄

[후렴]
…

· [후렴]처럼 대괄호로 부분을 표시하면 “후렴만”으로 고른 곡은 후렴만 들어갑니다.
· 빈 줄은 슬라이드를 끊습니다.
· 읽기 어렵거나 빠진 글자는 ○로 적어 두세요.`;

function SongEditor({ song, lyrics, onDone }: { song: SongInfo; lyrics: string; onDone: (saved: boolean) => void }) {
  const { toast } = useWorship();
  const [f, setF] = useState({
    title: song.title,
    aliases: song.aliases.join(", "),
    hymn: song.hymn ? String(song.hymn) : "",
    note: song.note,
    lyrics,
  });
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  function save() {
    start(async () => {
      const r = await saveSong({ id: song.id, ...f });
      if (!r.ok) return toast(r.error);
      setCachedLyrics(song.id, f.lyrics.replace(/\r/g, "").trim());
      toast("저장했습니다.");
      onDone(true);
    });
  }

  return (
    <div>
      <div className="text-[12.5px] text-muted">곡 편집</div>
      <h2 className="mb-1 mt-1.5 text-[clamp(22px,2.6vw,28px)] font-bold leading-tight tracking-[-.02em]">{song.title}</h2>
      <div className="mt-4 grid gap-3.5">
        <div className="grid grid-cols-[minmax(0,1fr)_160px] gap-3">
          <label className="grid gap-1">
            <span className={labelCls}>제목</span>
            <input className={inputCls} value={f.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>찬송가 장 (있으면)</span>
            <input className={inputCls} inputMode="numeric" value={f.hymn} onChange={(e) => set({ hymn: e.target.value })} />
          </label>
        </div>
        <label className="grid gap-1">
          <span className={labelCls}>다른 표기 (쉼표로 구분, 검색·자동 인식에 쓰임)</span>
          <input className={inputCls} value={f.aliases} onChange={(e) => set({ aliases: e.target.value })} />
        </label>
        <label className="grid gap-1">
          <span className={labelCls}>메모</span>
          <input className={inputCls} value={f.note} onChange={(e) => set({ note: e.target.value })} />
        </label>
        <label className="grid gap-1">
          <span className={labelCls}>가사</span>
          <textarea
            className={`${inputCls} min-h-80 resize-y leading-[1.7]`}
            value={f.lyrics}
            placeholder={LYRICS_PLACEHOLDER}
            onChange={(e) => set({ lyrics: e.target.value })}
          />
        </label>
        {f.lyrics.trim() && <SlidePreview text={f.lyrics} title={f.title} />}
        <div className="flex flex-wrap gap-2">
          <Btn variant="primary" onClick={save} disabled={pending}>
            {pending ? "저장 중…" : "저장"}
          </Btn>
          <Btn onClick={() => onDone(false)} disabled={pending}>
            취소
          </Btn>
        </div>
      </div>
    </div>
  );
}
