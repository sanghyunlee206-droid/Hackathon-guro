"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { matchRange } from "@/lib/worship/text";

const BTN = {
  default: "border-line bg-surface hover:bg-surface-2",
  primary: "border-accent bg-accent text-white hover:brightness-110",
  danger: "border-warn bg-surface text-warn hover:bg-warn-bg",
  ghost: "border-transparent bg-transparent text-muted hover:text-ink px-2",
} as const;

export function Btn({
  variant = "default",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
        size === "sm" ? "px-2.5 py-1.5 text-[13px]" : "px-3.5 py-2 text-sm"
      } ${BTN[variant]} ${className}`}
    />
  );
}

const PILL = {
  default: "bg-chip text-muted",
  warn: "bg-warn-bg text-warn",
  ok: "bg-teal-bg text-teal",
} as const;

export function Pill({ tone = "default", children, title }: { tone?: keyof typeof PILL; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={`whitespace-nowrap rounded-full px-2 text-xs leading-5 ${PILL[tone]}`}>
      {children}
    </span>
  );
}

const TYPE_TAG: Record<string, string> = {
  얼라인먼트: "bg-violet-bg text-violet font-semibold",
  "찾아가는 목요기도회": "bg-teal-bg text-teal font-semibold",
  기타: "bg-gold-bg text-gold font-semibold",
  주일예배: "bg-chip text-accent font-semibold",
};

export function TypeTag({ type }: { type: string }) {
  return <span className={`whitespace-nowrap rounded-full px-[7px] text-[11.5px] leading-[18px] ${TYPE_TAG[type] ?? "bg-chip text-muted"}`}>{type}</span>;
}

export function UpcomingTag() {
  return <span className="whitespace-nowrap rounded-full bg-coral-bg px-[7px] text-[11.5px] font-bold leading-[18px] text-coral">예정</span>;
}

export function KeyChip({ k }: { k: string }) {
  return (
    <span className="inline-block min-w-[30px] rounded-md bg-chip px-[7px] py-0.5 text-center font-mono text-[12.5px] font-semibold text-accent">
      {k}
    </span>
  );
}

export function KeyFlow({ flow, label }: { flow: string[]; label?: string }) {
  if (!flow.length) return null;
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 font-mono text-[13px]">
      {label && <span className="font-sans text-[12.5px] font-semibold text-muted">{label}</span>}
      {flow.map((k, i) => (
        <span key={i} className="contents">
          {i > 0 && <span className="text-muted">→</span>}
          <KeyChip k={k} />
        </span>
      ))}
    </div>
  );
}

/** compact 기준으로 q와 맞는 부분을 <mark>로 */
export function Highlight({ text, q }: { text: string; q: string }) {
  const r = q ? matchRange(text, q) : null;
  if (!r) return <>{text}</>;
  return (
    <>
      {text.slice(0, r[0])}
      <mark className="rounded-[3px] bg-hl px-px font-bold text-inherit">{text.slice(r[0], r[1])}</mark>
      {text.slice(r[1])}
    </>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-2 py-10 text-center text-muted">
      <b className="mb-1.5 block text-base text-ink">{title}</b>
      {children}
    </div>
  );
}

export function Callout({ tone = "default", children }: { tone?: "default" | "warn"; children: ReactNode }) {
  return (
    <div
      className={`mt-4 rounded-[10px] border-l-[3px] px-3.5 py-3 text-[13.5px] ${
        tone === "warn" ? "border-warn bg-warn-bg text-warn" : "border-accent bg-surface-2 text-muted"
      }`}
    >
      {children}
    </div>
  );
}

export const inputCls =
  "w-full min-w-0 rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-[15px] focus:bg-surface";
export const labelCls = "text-[12.5px] font-semibold text-muted";
