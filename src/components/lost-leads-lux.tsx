import type { LucideIcon } from "lucide-react";
import {
  Ban,
  CreditCard,
  DollarSign,
  Filter,
  Home,
  MoreHorizontal,
  PhoneOff,
  UserRound,
  UserX,
} from "lucide-react";
import type { LostLeadMotivoKpi } from "@/lib/leads-api";
import { cn } from "@/lib/utils";

export function slugMotivoKey(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "motivo"
  );
}

type MotivoTone = {
  test: (slug: string) => boolean;
  icon: LucideIcon;
  chip: string;
  iconBg: string;
  wash: string;
  bar: string;
};

const TONES: MotivoTone[] = [
  {
    test: (s) => s.includes("retorno") || s.includes("ligac"),
    icon: PhoneOff,
    chip: "bg-rose-500 text-white",
    iconBg: "bg-[#F04464] shadow-[0_6px_14px_rgba(240,68,100,0.35)]",
    wash: "border-[#F5B8C4] bg-gradient-to-br from-[#FFD6DE] to-[#FFF6F7] dark:border-[#F04464]/40 dark:from-[#3a1822] dark:to-[#141a22]",
    bar: "bg-[#F04464]",
  },
  {
    test: (s) => s.includes("invalido") || s.includes("numero"),
    icon: Ban,
    chip: "bg-teal-500 text-white",
    iconBg: "bg-[#F79009] shadow-[0_6px_14px_rgba(247,144,9,0.38)]",
    wash: "border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1] dark:border-[#F79009]/40 dark:from-[#3a2a14] dark:to-[#141a22]",
    bar: "bg-[#F79009]",
  },
  {
    test: (s) => s.includes("credito"),
    icon: CreditCard,
    chip: "bg-red-500 text-white",
    iconBg: "bg-[#E11D48] shadow-[0_6px_14px_rgba(225,29,72,0.32)]",
    wash: "border-[#F3B4C0] bg-gradient-to-br from-[#FFD9E0] to-[#FFF5F7] dark:border-[#E11D48]/40 dark:from-[#3a1620] dark:to-[#141a22]",
    bar: "bg-[#E11D48]",
  },
  {
    test: (s) =>
      s.includes("financeiro") || s.includes("renda") || s.includes("perfil"),
    icon: DollarSign,
    chip: "bg-amber-400 text-amber-950",
    iconBg: "bg-[#F79009] shadow-[0_6px_14px_rgba(247,144,9,0.38)]",
    wash: "border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1] dark:border-[#F79009]/40 dark:from-[#3a2a14] dark:to-[#141a22]",
    bar: "bg-[#F79009]",
  },
  {
    test: (s) =>
      s.includes("comprou") || s.includes("imovel") || s.includes("concorrente"),
    icon: Home,
    chip: "bg-sky-500 text-white",
    iconBg: "bg-[#2E90FA] shadow-[0_6px_14px_rgba(46,144,250,0.35)]",
    wash: "border-[#9DCEF5] bg-gradient-to-br from-[#D3ECFE] to-[#F4F9FE] dark:border-[#2E90FA]/40 dark:from-[#13283a] dark:to-[#141a22]",
    bar: "bg-[#2E90FA]",
  },
  {
    test: (s) => s.includes("funil"),
    icon: Filter,
    chip: "bg-slate-600 text-white",
    iconBg: "bg-[#475569] shadow-[0_6px_14px_rgba(71,85,105,0.32)]",
    wash: "border-[#C5CDD6] bg-gradient-to-br from-[#E4E9EE] to-[#F7F8FA] dark:border-white/15 dark:from-[#1c2430] dark:to-[#141a22]",
    bar: "bg-[#475569]",
  },
  {
    test: (s) => s.includes("desist") || s.includes("sem-interesse"),
    icon: UserRound,
    chip: "bg-violet-500 text-white",
    iconBg: "bg-[#875BF7] shadow-[0_6px_14px_rgba(135,91,247,0.35)]",
    wash: "border-[#D0BEF5] bg-gradient-to-br from-[#E6DBFF] to-[#F8F5FF] dark:border-[#875BF7]/40 dark:from-[#261838] dark:to-[#141a22]",
    bar: "bg-[#875BF7]",
  },
  {
    test: (s) => s.includes("sem-motivo") || s === "motivo",
    icon: UserX,
    chip: "bg-slate-500 text-white",
    iconBg: "bg-[#64748B] shadow-[0_6px_14px_rgba(100,116,139,0.32)]",
    wash: "border-[#C9D2DC] bg-gradient-to-br from-[#E8EDF2] to-[#F8FAFC] dark:border-white/15 dark:from-[#1c2430] dark:to-[#141a22]",
    bar: "bg-[#64748B]",
  },
];

const FALLBACK_TONES: MotivoTone[] = [
  {
    test: () => true,
    icon: MoreHorizontal,
    chip: "bg-teal-500 text-white",
    iconBg: "bg-[#12B5A0] shadow-[0_6px_14px_rgba(18,181,160,0.35)]",
    wash: "border-[#8FD9CF] bg-gradient-to-br from-[#C9F4EC] to-[#F3FBFA] dark:border-[#12B5A0]/40 dark:from-[#123830] dark:to-[#141a22]",
    bar: "bg-[#12B5A0]",
  },
  {
    test: () => true,
    icon: MoreHorizontal,
    chip: "bg-indigo-500 text-white",
    iconBg: "bg-[#4F46E5] shadow-[0_6px_14px_rgba(79,70,229,0.32)]",
    wash: "border-[#B7B4F0] bg-gradient-to-br from-[#DDD9FF] to-[#F6F5FF] dark:border-[#4F46E5]/40 dark:from-[#1c1840] dark:to-[#141a22]",
    bar: "bg-[#4F46E5]",
  },
  {
    test: () => true,
    icon: MoreHorizontal,
    chip: "bg-cyan-600 text-white",
    iconBg: "bg-[#0891B2] shadow-[0_6px_14px_rgba(8,145,178,0.32)]",
    wash: "border-[#8FD4E4] bg-gradient-to-br from-[#C8F0F8] to-[#F3FBFD] dark:border-[#0891B2]/40 dark:from-[#12343c] dark:to-[#141a22]",
    bar: "bg-[#0891B2]",
  },
];

function hashSlug(slug: string) {
  let hash = 0;
  for (const ch of slug) hash = (hash + ch.charCodeAt(0)) % 997;
  return hash;
}

function resolveTone(motivo: string): MotivoTone {
  const slug = slugMotivoKey(motivo);
  return (
    TONES.find((item) => item.test(slug)) ??
    FALLBACK_TONES[hashSlug(slug) % FALLBACK_TONES.length] ??
    FALLBACK_TONES[0]
  );
}

export function lostMotivoIcon(motivo: string): LucideIcon {
  return resolveTone(motivo).icon;
}

export function lostMotivoChipClass(motivo: string) {
  return resolveTone(motivo).chip;
}

export function lostMotivoKpiTone(motivo: string) {
  return resolveTone(motivo).iconBg;
}

const AVATAR = [
  "bg-sky-500",
  "bg-emerald-500",
  "bg-orange-500",
  "bg-violet-500",
  "bg-teal-500",
  "bg-rose-500",
];

export function lostLeadAvatarClass(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash + ch.charCodeAt(0)) % AVATAR.length;
  return AVATAR[hash] ?? AVATAR[0];
}

function kpiGridClass(count: number) {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-1 sm:grid-cols-2";
  if (count === 3) return "grid-cols-1 sm:grid-cols-3";
  if (count === 4) return "grid-cols-2 lg:grid-cols-4";
  if (count === 5) return "grid-cols-2 md:grid-cols-3 xl:grid-cols-5";
  if (count === 6) return "grid-cols-2 md:grid-cols-3 xl:grid-cols-6";
  return "grid-cols-2 md:grid-cols-3 xl:grid-cols-4";
}

function formatPct(pct: number) {
  return `${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

export function LostLeadsMotivoKpis({
  items,
  active,
  onSelect,
}: {
  items: LostLeadMotivoKpi[];
  total?: number;
  active: string;
  onSelect: (motivo: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div
      className={cn(
        "grid w-full items-stretch gap-3 p-3 sm:p-4",
        kpiGridClass(items.length),
      )}
    >
      {items.map((item) => {
        const tone = resolveTone(item.motivo);
        const Icon = tone.icon;
        const selected = active.toLowerCase() === item.motivo.toLowerCase();
        const share = Math.max(0, Math.min(100, item.pct));
        return (
          <button
            key={item.motivo}
            type="button"
            onClick={() => onSelect(selected ? "all" : item.motivo)}
            aria-pressed={selected}
            className={cn(
              "flex h-full min-h-[8.25rem] flex-col rounded-xl border px-3.5 py-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition",
              "hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(15,23,42,0.08)]",
              tone.wash,
              selected && "ring-2 ring-primary/35 shadow-[0_8px_18px_rgba(15,23,42,0.08)]",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-white",
                  tone.iconBg,
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="text-right">
                <p className="text-2xl font-bold leading-none tabular-nums text-foreground">
                  {item.count}
                </p>
                <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                  {formatPct(item.pct)}
                </p>
              </div>
            </div>
            <p
              className="mt-3 line-clamp-2 min-h-[2.25rem] text-xs font-medium leading-snug text-foreground/80"
              title={item.motivo}
            >
              {item.motivo}
            </p>
            <div className="mt-auto pt-2.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className={cn("h-full rounded-full", tone.bar)}
                  style={{ width: `${share}%` }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
