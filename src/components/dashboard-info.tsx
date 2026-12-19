import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, FileText, Wallet } from "lucide-react";
import { AnimatedNumber } from "@/components/animated-number";
import { cn } from "@/lib/utils";

const BAR_COLORS = ["#0ea5e9", "#14b8a6", "#8b5cf6", "#f59e0b"];
const EQUIPE_COLORS = ["#22c55e", "#8b5cf6", "#0ea5e9", "#f59e0b", "#f43f5e"];

export function DashRankBars({
  items,
  format = "number",
}: {
  items: Array<{ id: string; nome: string; valor: number }>;
  format?: "number" | "money";
}) {
  const max = Math.max(...items.map((i) => i.valor), 0);
  const total = items.reduce((s, i) => s + i.valor, 0);
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const pct =
          total > 0 ? Math.round((item.valor / total) * 1000) / 10 : 0;
        const width =
          item.valor <= 0 || max <= 0
            ? 0
            : Math.max(8, (item.valor / max) * 100);
        return (
          <div
            key={item.id}
            className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-2 text-xs"
          >
            <p className="truncate text-foreground">
              <span className="mr-1.5 text-muted-foreground">{index + 1}.</span>
              {item.nome}
            </p>
            <div
              className="h-2.5 overflow-hidden rounded-full"
              style={{ backgroundColor: `${BAR_COLORS[index % BAR_COLORS.length]}22` }}
            >
              <motion.div
                className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${width}%` }}
                transition={{ duration: 0.7, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
                style={{ backgroundColor: BAR_COLORS[index % BAR_COLORS.length] }}
              />
            </div>
            <span className="text-muted-foreground">
              <AnimatedNumber
                value={item.valor}
                format={format === "money" ? "currency" : "number"}
              />
              {pct >= 10 ? `  ${pct}%` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function DashShareDonut({
  items,
  centerLabel,
}: {
  items: Array<{ nome: string; valor: number }>;
  centerLabel: string;
}) {
  const total = items.reduce((s, i) => s + i.valor, 0);
  const r = 34;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 100 100" className="-rotate-90">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#DDD6FE"
            strokeWidth="12"
          />
          {total > 0
            ? items.map((item, index) => {
                const len = (item.valor / total) * circ;
                const node = (
                  <motion.circle
                    key={item.nome}
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    strokeWidth="12"
                    stroke={EQUIPE_COLORS[index % EQUIPE_COLORS.length]}
                    strokeDashoffset={-acc}
                    initial={{ strokeDasharray: `0 ${circ}` }}
                    animate={{ strokeDasharray: `${len} ${circ - len}` }}
                    transition={{ duration: 0.8, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  />
                );
                acc += len;
                return node;
              })
            : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] text-muted-foreground">{centerLabel}</span>
          <span className="text-lg font-semibold tabular-nums">{total}</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
        {items.map((item, index) => {
          const pct = total ? Math.round((item.valor / total) * 1000) / 10 : 0;
          return (
            <li
              key={item.nome}
              className="flex items-center justify-between gap-2"
            >
              <span className="flex min-w-0 items-center gap-2 truncate text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: EQUIPE_COLORS[index % EQUIPE_COLORS.length],
                  }}
                />
                {item.nome}
              </span>
              <span className="tabular-nums text-foreground">
                {item.valor} · ({pct}%)
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DashPipelineDonut({
  aprovadas,
  reprovadas,
  emAnalise,
}: {
  aprovadas: number;
  reprovadas: number;
  emAnalise: number;
}) {
  const total = aprovadas + reprovadas + emAnalise;
  const rows = [
    { label: "Aprovadas", value: aprovadas, color: "#22c55e" },
    { label: "Reprovadas", value: reprovadas, color: "#f43f5e" },
    { label: "Em análise", value: emAnalise, color: "#eab308" },
  ];
  const r = 36;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative size-32 shrink-0">
        <svg viewBox="0 0 100 100" className="-rotate-90">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            className="stroke-[#E9D5FF]"
            strokeWidth="11"
          />
          {total > 0
            ? rows.map((row) => {
                const len = (row.value / total) * circ;
                const node = (
                  <motion.circle
                    key={row.label}
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    strokeWidth="11"
                    stroke={row.color}
                    strokeDashoffset={-acc}
                    initial={{ strokeDasharray: `0 ${circ}` }}
                    animate={{
                      strokeDasharray: `${Math.max(len, row.value ? 4 : 0)} ${circ}`,
                    }}
                    transition={{ duration: 0.85, delay: rows.indexOf(row) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  />
                );
                acc += len;
                return node;
              })
            : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold">
            <AnimatedNumber value={emAnalise} />
          </span>
          <span className="text-[10px] text-muted-foreground">pendentes</span>
        </div>
      </div>
      <div className="w-full min-w-0 flex-1 space-y-3">
        {rows.map((row) => {
          const pct = total ? Math.round((row.value / total) * 1000) / 10 : 0;
          return (
            <div key={row.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  {row.label}
                </span>
                <span className="tabular-nums text-foreground">
                  {row.value} · {pct}%
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full"
                style={{ backgroundColor: `${row.color}22` }}
              >
                <motion.div
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(row.value ? 6 : 0, pct)}%` }}
                  transition={{ duration: 0.7, delay: rows.indexOf(row) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  style={{ backgroundColor: row.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DashDocResumo({
  aprovadas,
  vendas,
  vgv,
  extra,
  showAprovacoes = true,
}: {
  aprovadas: number;
  vendas: number;
  vgv: number;
  extra?: ReactNode;
  showAprovacoes?: boolean;
}) {
  const rows = [
    ...(showAprovacoes
      ? [
          {
            label: "Aprovações",
            value: aprovadas,
            format: "number" as const,
            icon: FileText,
            tone: "bg-[#2E90FA] text-white shadow-[0_6px_14px_rgba(46,144,250,0.35)]",
          },
        ]
      : []),
    {
      label: "Viraram venda",
      value: vendas,
      format: "number" as const,
      icon: CheckCircle2,
      tone: "bg-[#12B76A] text-white shadow-[0_6px_14px_rgba(18,183,106,0.35)]",
    },
    {
      label: "VGV do mês",
      value: vgv,
      format: "currency" as const,
      icon: Wallet,
      tone: "bg-[#12B5A0] text-white shadow-[0_6px_14px_rgba(18,181,160,0.35)]",
    },
  ];
  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const Icon = row.icon;
        return (
          <div key={row.label} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full",
                row.tone,
              )}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground">{row.label}</p>
            </div>
            <span className="text-sm font-semibold">
              <AnimatedNumber value={row.value} format={row.format} />
            </span>
          </div>
        );
      })}
      {extra}
    </div>
  );
}
