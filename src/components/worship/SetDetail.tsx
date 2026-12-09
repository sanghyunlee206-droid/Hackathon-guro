"use client";

import { Fragment, useRef, useState } from "react";
import { daysBetween, fmtDate, shortDate } from "@/lib/worship/dates";
import { keyFlow } from "@/lib/worship/keys";
import { shareText } from "@/lib/worship/share";
import { buildSubtitlePptx } from "@/lib/worship/subtitles";
import { numberItems, songTitle, type WorshipSetData } from "@/lib/worship/types";
import { prevUse } from "@/lib/worship/usage";
import { fetchLyrics, useWorship } from "./context";
import { Btn, Callout, KeyChip, KeyFlow, Pill, TypeTag } from "./ui";

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function copyText(text: string, pre: HTMLElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 복사가 막힌 화면: 글을 선택해 두고 직접 복사하게 한다
    if (pre) {
      const r = document.createRange();
      r.selectNodeContents(pre);
      const sel = getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
    return false;
  }
}

export function SetDetail({
  set,
  onBack,
  onEdit,
  onCopyAsNew,
}: {
  set: WorshipSetData;
  onBack: () => void;
  onEdit: () => void;
  onCopyAsNew: () => void;
}) {
  const { catalog, index, settings, toast, openSong } = useWorship();
  const [building, setBuilding] = useState(false);
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const share = shareText(set, catalog);
  const main = set.items.filter((it) => it.group !== "예비곡");
  const noLyrics = main.filter((it) => !(it.songId && catalog[it.songId]?.hasLyrics));

  async function buildPpt() {
    setBuilding(true);
    try {
      const ids = set.items.map((it) => it.songId).filter((x): x is string => !!x);
      const lyr = await fetchLyrics(ids);
      const r = await buildSubtitlePptx(set, catalog, async (id) => lyr[id] ?? "", settings);
      download(r.blob, r.fileName);
      toast(
        `${r.fileName} 저장했습니다.` +
          (r.missing.length ? ` 가사 없는 곡 ${r.missing.length}곡(${r.missing.join(", ")})은 제목과 ○○○만 들어갔습니다.` : ""),
      );
    } catch (e) {
      console.error(e);
      toast("자막 PPT를 만들지 못했습니다. 다시 눌러 주세요.");
    } finally {
      setBuilding(false);
    }
  }

  return (
    <div>
      <Btn variant="ghost" className="mb-2 min-[820px]:hidden" onClick={onBack}>
        ← 목록
      </Btn>
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
        <TypeTag type={set.type} />
        <span>{fmtDate(set.date)}</span>
      </div>
      <h2 className="mb-1 mt-1.5 text-[clamp(22px,2.6vw,28px)] font-bold leading-tight tracking-[-.02em]">{set.label || set.type}</h2>
      <KeyFlow flow={keyFlow(set.items)} />

      <div className="mt-4 flex flex-wrap gap-2">
        <Btn variant="primary" onClick={buildPpt} disabled={building}>
          {building ? "자막 만드는 중…" : "자막 PPT 만들기"}
        </Btn>
        <Btn onClick={onEdit}>편집</Btn>
        <Btn onClick={onCopyAsNew}>이 세트로 새로 짜기</Btn>
      </div>

      {!set.items.length ? (
        <p className="mt-2.5 text-[13px] text-muted">이 날은 곡 기록이 없습니다.</p>
      ) : (
        <>
          <ol className="mt-[18px] border-t border-line">
            {numberItems(set.items).map(({ item: it, num: n, header }, i) => {
              const song = it.songId ? catalog[it.songId] : undefined;
              const pu = it.songId ? prevUse(index, it.songId, set.date, set.id) : null;
              const gap = pu ? daysBetween(pu.date, set.date) : null;
              const hymn = it.hymn ?? song?.hymn;
              return (
                <Fragment key={i}>
                  {header && <li className="border-b border-line pb-1 pt-3.5 text-xs tracking-[.04em] text-muted">{header}</li>}
                  <li className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1 border-b border-line py-[11px]">
                    <span className="text-right font-mono text-[13px] text-muted">{n}</span>
                    <button
                      type="button"
                      className="cursor-pointer text-left text-base font-semibold hover:underline hover:underline-offset-[3px]"
                      onClick={() => it.songId && openSong(it.songId)}
                    >
                      {songTitle(catalog, it.songId, it.title)}
                    </button>
                    {it.key ? <KeyChip k={it.key} /> : <span />}
                    <div className="col-start-2 col-end-4 flex flex-wrap gap-1.5">
                      {it.chorus && <Pill>후렴만</Pill>}
                      {it.notes.map((x, j) => (
                        <Pill key={j}>{x}</Pill>
                      ))}
                      {hymn && <Pill>찬송가 {hymn}장</Pill>}
                      {it.mark && (
                        <Pill title="에버노트 원본 표시">
                          <span className="font-mono">{it.mark}</span>
                        </Pill>
                      )}
                      {gap != null && gap <= 56 && pu && (
                        <Pill tone={gap <= 28 ? "warn" : "default"}>
                          직전 {Math.round(gap / 7)}주 전 ({shortDate(pu.date)})
                        </Pill>
                      )}
                      {song?.hasLyrics ? (
                        <Pill tone="ok">{song.autoLyrics ? "가사 ✓ (악보 자동·확인 필요)" : "가사 ✓"}</Pill>
                      ) : (
                        <Pill tone="warn">가사 없음</Pill>
                      )}
                    </div>
                  </li>
                </Fragment>
              );
            })}
          </ol>

          <div className="mt-[18px] overflow-hidden rounded-[10px] border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-2.5 border-b border-line bg-gold-bg px-3 py-2.5">
              <b className="text-[13.5px] text-gold">카톡 공유용</b>
              <Btn
                variant="primary"
                size="sm"
                onClick={async () => {
                  const ok = await copyText(share, preRef.current);
                  if (ok) {
                    toast("복사했습니다. 카톡에 붙여넣으세요.");
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } else toast("자동 복사가 막혀 있습니다. 선택된 글을 Ctrl+C(휴대폰은 길게 눌러 복사)로 복사하세요.");
                }}
              >
                {copied ? "복사됨 ✓" : "텍스트 복사"}
              </Btn>
            </div>
            <pre ref={preRef} className="m-0 select-text whitespace-pre-wrap px-3.5 py-3 font-sans text-sm leading-[1.7]">
              {share}
            </pre>
          </div>

          <Callout tone={noLyrics.length ? "warn" : "default"}>
            {noLyrics.length
              ? `가사가 없는 ${noLyrics.length}곡(${noLyrics.map((it) => songTitle(catalog, it.songId, it.title)).join(", ")})은 자막에 제목과 ○○○만 들어갑니다. 곡 라이브러리에서 가사를 넣어 주세요.`
              : `${main.length}곡 모두 가사가 있습니다. 자막 PPT를 바로 만들 수 있습니다.`}
          </Callout>
        </>
      )}
    </div>
  );
}
