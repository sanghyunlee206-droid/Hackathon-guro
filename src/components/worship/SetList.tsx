"use client";

import { Fragment } from "react";
import { shortDate, todayISO } from "@/lib/worship/dates";
import { keyFlow } from "@/lib/worship/keys";
import { compact, titleMatches } from "@/lib/worship/text";
import { numberItems, songTitle, type WorshipSetData } from "@/lib/worship/types";
import { useWorship } from "./context";
import { Empty, Highlight, TypeTag, UpcomingTag } from "./ui";

export function filterSets(sets: WorshipSetData[], scoped: WorshipSetData[], q: string, filter: string, catalog: ReturnType<typeof useWorship>["catalog"]) {
  // 검색어가 있으면 탭과 상관없이 주일예배·기도회 세트를 함께 찾는다
  let out = (q ? sets : scoped).filter((s) => filter === "전체" || s.type === filter);
  if (q) {
    out = out.filter(
      (s) =>
        compact(s.date + s.label + s.type).includes(q) ||
        s.items.some((it) => titleMatches(songTitle(catalog, it.songId, it.title), (it.songId && catalog[it.songId]?.aliases) || [], q)),
    );
  }
  return out;
}

export function SetList({
  list,
  q,
  emptyPool,
  selected,
  onSelect,
}: {
  list: WorshipSetData[];
  q: string;
  emptyPool: boolean;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const { catalog } = useWorship();
  if (!list.length) {
    return emptyPool ? (
      <Empty title="아직 기록이 없습니다">“새 세트”로 첫 세트리스트를 기록하세요.</Empty>
    ) : (
      <Empty title="찾는 세트가 없습니다">검색어나 구분 필터를 바꿔 보세요.</Empty>
    );
  }
  const today = todayISO();
  const sunCount = q ? list.filter((s) => s.type === "주일예배").length : 0;

  return (
    <>
      {q && (
        <div className="border-b border-line px-3.5 py-2 text-[13px] text-muted">
          검색 결과 · 주일예배 {sunCount}개 · 기도회·집회 {list.length - sunCount}개
        </div>
      )}
      {list.map((s, si) => {
        const y = s.date.slice(0, 4);
        const showYear = si === 0 || list[si - 1].date.slice(0, 4) !== y;
        return (
          <Fragment key={s.id}>
            {showYear && (
              <div className="sticky top-0 z-[1] border-b border-line bg-surface px-3.5 pb-1.5 pt-2.5 font-mono text-xs tracking-[.08em] text-accent">{y}</div>
            )}
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              aria-current={selected === s.id}
              className="block w-full cursor-pointer border-b border-line px-3.5 py-[11px] text-left hover:bg-surface-2 aria-[current=true]:bg-chip aria-[current=true]:shadow-[inset_3px_0_0_var(--color-accent)]"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[13.5px] font-semibold tabular-nums">{shortDate(s.date)}</span>
                {s.date >= today && <UpcomingTag />}
                {(q || (s.type !== "목요기도회" && s.type !== "주일예배")) && <TypeTag type={s.type} />}
                {s.label && <span className="text-[13px] text-muted">{s.label}</span>}
                <span className="ml-auto font-mono text-xs">{keyFlow(s.items).join(" › ")}</span>
              </div>
              <ol className="mt-1.5 grid gap-px text-[13px]">
                {!s.items.length && <li className="text-muted">곡 기록 없음</li>}
                {numberItems(s.items).map(({ item: it, num, header }, i) => {
                  const t = songTitle(catalog, it.songId, it.title);
                  const hit = !!q && titleMatches(t, (it.songId && catalog[it.songId]?.aliases) || [], q);
                  return (
                    <Fragment key={i}>
                      {header && <li className="mt-0.5 text-[11.5px] text-muted">— {header}</li>}
                      <li
                        className={`grid grid-cols-[18px_minmax(0,1fr)_auto] items-baseline gap-1.5 ${hit ? "-mx-1 rounded bg-hl-row px-1 font-bold" : ""}`}
                      >
                        <span className={`text-right font-mono text-[11.5px] ${hit ? "text-ink" : "text-muted"}`}>{num}.</span>
                        <span>
                          {hit ? <Highlight text={t} q={q} /> : t}
                          {it.chorus && <span className="ml-1 text-[11px] text-muted">(후렴)</span>}
                        </span>
                        <span className={`font-mono text-[11.5px] ${hit ? "text-ink" : "text-muted"}`}>{it.key}</span>
                      </li>
                    </Fragment>
                  );
                })}
              </ol>
            </button>
          </Fragment>
        );
      })}
    </>
  );
}
