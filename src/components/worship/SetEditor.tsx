"use client";

import { useState, useTransition } from "react";
import { deleteSet, saveSet } from "@/app/actions";
import { daysBetween, fmtDate, nextSunday, nextThursday } from "@/lib/worship/dates";
import { keyFlow } from "@/lib/worship/keys";
import { findSongByTitle } from "@/lib/worship/match";
import { GROUPS, SET_TYPES, groupRank, songTitle, type Group, type SetType, type WorshipSetData } from "@/lib/worship/types";
import { prevUse, topKeys } from "@/lib/worship/usage";
import { useWorship } from "./context";
import { Btn, KeyFlow, Pill, inputCls, labelCls } from "./ui";

export interface DraftItem {
  uid: string;
  title: string;
  key: string;
  group: Group;
  chorus: boolean;
  notes: string;
  hymn: number | null;
  mark: string | null;
}

export interface Draft {
  origId: string | null;
  date: string;
  type: SetType;
  label: string;
  items: DraftItem[];
}

let uidSeq = 0;
const uid = () => `r${++uidSeq}`;
const blank = (group: Group = "본 세트"): DraftItem => ({ uid: uid(), title: "", key: "", group, chorus: false, notes: "", hymn: null, mark: null });

/** 편집: 기존 세트 그대로 / 복사: 본 세트·추가만 새 날짜로 / 새 세트: 빈 칸 */
export function makeDraft(mode: "edit" | "copy" | "new", scope: "sunday" | "weekday", catalog: ReturnType<typeof useWorship>["catalog"], s?: WorshipSetData): Draft {
  if (mode === "edit" && s) {
    return {
      origId: s.id, date: s.date, type: s.type, label: s.label,
      items: s.items.map((it) => ({
        uid: uid(), title: songTitle(catalog, it.songId, it.title), key: it.key, group: it.group,
        chorus: it.chorus, notes: it.notes.join(", "), hymn: it.hymn, mark: it.mark,
      })),
    };
  }
  const type: SetType = s ? s.type : scope === "sunday" ? "주일예배" : "목요기도회";
  const items: DraftItem[] =
    mode === "copy" && s
      ? s.items
          .filter((it) => groupRank(it.group) <= 1)
          .map((it) => ({ ...blank(), title: songTitle(catalog, it.songId, it.title), key: it.key }))
      : [];
  // 새 세트: 기도회·집회는 빈 칸 7곡, 주일예배는 3곡 + 말씀 후 찬양·파송곡 한 칸씩
  const need = s ? 1 : type === "주일예배" ? 3 : 7;
  while (items.length < need) items.push(blank());
  if (!s && type === "주일예배") items.push(blank("말씀 후 찬양"), blank("파송곡"));
  return { origId: null, date: type === "주일예배" ? nextSunday() : nextThursday(), type, label: "", items };
}

function RowHint({ item, draft }: { item: DraftItem; draft: Draft }) {
  const { catalog, index } = useWorship();
  if (!item.title.trim()) return null;
  const id = findSongByTitle(catalog, item.title);
  if (!id) return <p className="text-xs text-muted">새 곡으로 라이브러리에 추가됩니다</p>;
  const pu = prevUse(index, id, draft.date, draft.origId ?? undefined);
  const keys = topKeys(index, id).slice(0, 3);
  const g = pu ? daysBetween(pu.date, draft.date) : null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {pu && g != null ? (
        <Pill tone={g <= 28 ? "warn" : "default"}>
          직전 {fmtDate(pu.date)} · {Math.max(0, Math.round(g / 7))}주 전
        </Pill>
      ) : (
        <Pill>처음 부르는 곡</Pill>
      )}
      {keys.length > 0 && <Pill>주로 {keys.join(", ")}</Pill>}
      {catalog[id]?.hasLyrics ? <Pill tone="ok">가사 ✓</Pill> : <Pill>가사 없음</Pill>}
    </div>
  );
}

export function SetEditor({ initial, onDone, onCancel }: { initial: Draft; onDone: (id: string | null) => void; onCancel: () => void }) {
  const { catalog, index, toast } = useWorship();
  const [draft, setDraft] = useState(initial);
  const [pending, start] = useTransition();
  const [delArmed, setDelArmed] = useState(false);

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setItem = (i: number, patch: Partial<DraftItem>) =>
    setDraft((d) => ({ ...d, items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const move = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      const items = [...d.items];
      [items[i], items[i + dir]] = [items[i + dir], items[i]];
      return { ...d, items };
    });
  const remove = (i: number) => setDraft((d) => ({ ...d, items: d.items.filter((_, j) => j !== i) }));
  /** 묶음 순서에 맞는 자리에 빈 줄 (본 세트·추가는 말씀 후 찬양 앞) */
  const addRow = (group: Group) =>
    setDraft((d) => {
      const r = Math.max(groupRank(group), 1);
      const i = d.items.findIndex((it) => groupRank(it.group) > r);
      const items = [...d.items];
      items.splice(i < 0 ? items.length : i, 0, blank(group));
      return { ...d, items };
    });

  /** 아는 곡을 입력하면 키가 비어 있을 때 가장 많이 쓴 키를 채운다 */
  const onTitleCommit = (i: number, title: string) => {
    const id = findSongByTitle(catalog, title);
    if (id && !draft.items[i].key) {
      const k = topKeys(index, id)[0];
      if (k) setItem(i, { key: k });
    }
  };

  function save() {
    start(async () => {
      const r = await saveSet({
        origId: draft.origId,
        date: draft.date,
        type: draft.type,
        label: draft.label,
        items: draft.items.map((it) => ({
          title: it.title, key: it.key.trim(), group: it.group, chorus: it.chorus,
          notes: it.notes.split(",").map((x) => x.trim()).filter(Boolean), hymn: it.hymn, mark: it.mark,
        })),
      });
      if (!r.ok) return toast(r.error);
      toast("저장했습니다.");
      onDone(r.data);
    });
  }

  function del() {
    if (!draft.origId) return;
    if (!delArmed) {
      setDelArmed(true);
      setTimeout(() => setDelArmed(false), 4000);
      return;
    }
    const id = draft.origId;
    start(async () => {
      const r = await deleteSet(id);
      if (!r.ok) return toast(r.error);
      toast("삭제했습니다.");
      onDone(null);
    });
  }

  return (
    <div>
      <div className="text-[12.5px] text-muted">{draft.origId ? "세트 편집" : "새 세트"}</div>
      <h2 className="mb-1 mt-1.5 text-[clamp(22px,2.6vw,28px)] font-bold leading-tight tracking-[-.02em]">
        {draft.origId ? fmtDate(initial.date) : "새 세트리스트"}
      </h2>

      <div className="mt-4 grid gap-3.5">
        <div className="grid grid-cols-2 gap-3 min-[820px]:grid-cols-[160px_200px_minmax(0,1fr)]">
          <label className="grid gap-1">
            <span className={labelCls}>날짜</span>
            <input className={inputCls} type="date" value={draft.date} onChange={(e) => update({ date: e.target.value })} />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>구분</span>
            <select className={inputCls} value={draft.type} onChange={(e) => update({ type: e.target.value as SetType })}>
              {SET_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="col-span-2 grid gap-1 min-[820px]:col-span-1">
            <span className={labelCls}>메모 (장소·인도자 등)</span>
            <input className={inputCls} value={draft.label} placeholder="예: 제주 찾목기" onChange={(e) => update({ label: e.target.value })} />
          </label>
        </div>

        <div className="grid gap-1">
          <span className={labelCls}>곡 순서</span>
          <div className="grid gap-2">
            {draft.items.map((it, i) => (
              <div key={it.uid} className="grid grid-cols-[24px_minmax(0,1fr)_84px_auto] items-center gap-2 rounded-[10px] border border-line bg-surface p-2">
                <span className="text-right font-mono text-[13px] text-muted">{i + 1}</span>
                <input
                  className={inputCls}
                  list="song-titles"
                  value={it.title}
                  placeholder="곡 제목"
                  aria-label={`${i + 1}번 곡 제목`}
                  onChange={(e) => setItem(i, { title: e.target.value })}
                  onBlur={(e) => onTitleCommit(i, e.target.value)}
                />
                <input className={inputCls} value={it.key} placeholder="키" aria-label={`${i + 1}번 곡 키`} onChange={(e) => setItem(i, { key: e.target.value })} />
                <span className="flex gap-1">
                  <IconBtn label="위로" disabled={i === 0} onClick={() => move(i, -1)}>↑</IconBtn>
                  <IconBtn label="아래로" disabled={i === draft.items.length - 1} onClick={() => move(i, 1)}>↓</IconBtn>
                  <IconBtn label="삭제" onClick={() => remove(i)}>×</IconBtn>
                </span>
                <div className="col-start-2 col-end-5 flex flex-wrap items-center gap-2 text-[13px]">
                  <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <input type="checkbox" checked={it.chorus} onChange={(e) => setItem(i, { chorus: e.target.checked })} /> 후렴만
                  </label>
                  <select
                    className={`${inputCls} w-auto! py-1.5 text-[13px]`}
                    aria-label="묶음"
                    value={it.group}
                    onChange={(e) => setItem(i, { group: e.target.value as Group })}
                  >
                    {GROUPS.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                  <input
                    className={`${inputCls} min-w-[120px] flex-1 py-1.5 text-[13px]`}
                    value={it.notes}
                    placeholder="메모 (새찬양, 4/4, 말씀 중 …)"
                    onChange={(e) => setItem(i, { notes: e.target.value })}
                  />
                </div>
                <div className="col-start-2 col-end-5">
                  <RowHint item={it} draft={draft} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => addRow("본 세트")}>+ 곡 추가</Btn>
          <Btn onClick={() => addRow("말씀 후 찬양")}>+ 말씀 후 찬양</Btn>
          <Btn onClick={() => addRow("파송곡")}>+ 파송곡</Btn>
        </div>
        <KeyFlow flow={keyFlow(draft.items)} label="키 흐름" />

        <div className="flex flex-wrap gap-2">
          <Btn variant="primary" onClick={save} disabled={pending}>
            {pending ? "저장 중…" : "저장"}
          </Btn>
          <Btn onClick={onCancel} disabled={pending}>
            취소
          </Btn>
          {draft.origId && (
            <Btn variant="danger" onClick={del} disabled={pending}>
              {delArmed ? "한 번 더 누르면 삭제" : "세트 삭제"}
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-[30px] cursor-pointer rounded-md border border-line bg-surface text-muted hover:bg-surface-2 hover:text-ink disabled:cursor-default disabled:opacity-40"
    >
      {children}
    </button>
  );
}
