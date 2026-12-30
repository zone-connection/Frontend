import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  sameDay,
  startOfMonth,
  startOfWeek,
  toDateInput,
} from "@/components/agenda-board";
import { relationName } from "@/components/comissao-lancamento-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SOFT_SURFACE } from "@/lib/soft-surface";
import type { Comissao } from "@/lib/financeiro-api";
import {
  eventosCalendarioComissao,
  type EventoCalendarioComissao,
} from "@/lib/comissao-calendario-eventos";
import {
  brl,
  brlCompact,
  formatDate,
  parseFinanceiroDay,
  statusBadgeClass,
  statusLabel,
} from "@/lib/financeiro-mock";
import { cn } from "@/lib/utils";

export { eventosCalendarioComissao, filterComissoesCalendario } from "@/lib/comissao-calendario-eventos";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function dayKey(iso: string | null | undefined) {
  return parseFinanceiroDay(iso ?? undefined) ? String(iso).slice(0, 10) : null;
}

function comissaoComMaisDeUmaParte(item: Comissao) {
  const fatias = item.fatias ?? [];
  const corretores = new Set(
    fatias.filter((fatia) => fatia.papel !== "gerente").map((fatia) => fatia.userId),
  );
  const gerentes = new Set(
    fatias.filter((fatia) => fatia.papel === "gerente").map((fatia) => fatia.userId),
  );
  return corretores.size > 1 || gerentes.size > 1;
}

function toneFor(
  item: Comissao,
  todayKey: string,
  evento?: Pick<EventoCalendarioComissao, "dateKey" | "paga">,
) {
  const key = evento?.dateKey ?? dayKey(item.dataPrevistaRecebimento);
  const paga = evento?.paga ?? item.status === "paga";
  if (!paga && key && key < todayKey) {
    return "border-destructive/30 bg-destructive/10 text-destructive";
  }
  if (comissaoComMaisDeUmaParte(item)) {
    return "border-violet-300/80 bg-violet-500/15 text-violet-900 dark:text-violet-100";
  }
  if ((item.quantidadeParcelas ?? item.parcelas?.length ?? 0) > 1) {
    return "border-amber-300/80 bg-amber-500/15 text-amber-900 dark:text-amber-100";
  }
  if (item.status === "liberada") {
    return "border-amber-200/80 bg-amber-500/10 text-amber-800 dark:text-amber-200";
  }
  if (paga) {
    return "border-emerald-200/80 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
  }
  return "border-sky-200/80 bg-sky-500/10 text-sky-800 dark:text-sky-200";
}

export function ComissaoCalendario({
  items,
  amountOf,
  hideValues,
  onOpen,
}: {
  items: Comissao[];
  amountOf: (item: Comissao) => number;
  hideValues: boolean;
  onOpen: (item: Comissao) => void;
}) {
  const today = new Date();
  const todayKey = toDateInput(today);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [selected, setSelected] = useState(() => today);

  const eventos = useMemo(
    () =>
      items.flatMap((item) =>
        eventosCalendarioComissao(item, amountOf(item)),
      ),
    [amountOf, items],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, EventoCalendarioComissao[]>();
    for (const evento of eventos) {
      const list = map.get(evento.dateKey) ?? [];
      list.push(evento);
      map.set(evento.dateKey, list);
    }
    return map;
  }, [eventos]);

  const monthStart = startOfMonth(month);
  const cells = useMemo(() => {
    const gridStart = startOfWeek(monthStart);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [monthStart]);

  const selectedKey = toDateInput(selected);
  const selectedItems = byDay.get(selectedKey) ?? [];

  const monthItems = useMemo(() => {
    const prefix = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}`;
    return eventos.filter((evento) => evento.dateKey.startsWith(prefix));
  }, [eventos, monthStart]);

  const aReceberMes = monthItems
    .filter((evento) => !evento.paga)
    .reduce((sum, evento) => sum + evento.valor, 0);
  const atrasadas = monthItems.filter(
    (evento) => !evento.paga && evento.dateKey < todayKey,
  ).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className={cn(SOFT_SURFACE, "p-4 sm:p-5")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold capitalize">
              {monthStart.toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <p className="text-xs text-muted-foreground">
              Previsto neste mês:{" "}
              <span
                className={cn(
                  "font-medium tabular-nums text-foreground",
                  hideValues && "blur-sm select-none",
                )}
              >
                {brl(aReceberMes)}
              </span>
              {atrasadas > 0 ? ` · ${atrasadas} em atraso` : null}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Mês anterior"
              onClick={() =>
                setMonth(
                  new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1),
                )
              }
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => {
                const now = new Date();
                setMonth(startOfMonth(now));
                setSelected(now);
              }}
            >
              Hoje
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Próximo mês"
              onClick={() =>
                setMonth(
                  new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1),
                )
              }
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {WEEKDAYS.map((label) => (
            <span key={label} className="py-1">
              {label}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border/60">
          {cells.map((day) => {
            const inMonth = day.getMonth() === monthStart.getMonth();
            const key = toDateInput(day);
            const dayItems = byDay.get(key) ?? [];
            const total = dayItems.reduce((sum, evento) => sum + evento.valor, 0);
            const isToday = sameDay(day, today);
            const isSelected = sameDay(day, selected);
            const hasAtraso = dayItems.some(
              (evento) => !evento.paga && evento.dateKey < todayKey,
            );
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(day)}
                className={cn(
                  "flex min-h-[5.5rem] flex-col items-start gap-1 bg-card p-1.5 text-left sm:min-h-[6.5rem] sm:p-2",
                  !inMonth && "bg-muted/30 text-muted-foreground/50",
                  isSelected && "ring-2 ring-inset ring-primary",
                  isToday && !isSelected && "bg-primary/5",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs",
                    isToday && "bg-primary font-semibold text-primary-foreground",
                    hasAtraso && !isToday && "font-semibold text-destructive",
                  )}
                >
                  {day.getDate()}
                </span>
                {dayItems.length > 0 ? (
                  <span
                    className={cn(
                      "w-full truncate text-[10px] font-medium tabular-nums sm:text-[11px]",
                      hideValues && "blur-[5px] select-none",
                    )}
                  >
                    {brlCompact(total)}
                  </span>
                ) : null}
                <span className="hidden w-full space-y-0.5 sm:block">
                  {dayItems.slice(0, 2).map((evento) => (
                    <span
                      key={evento.key}
                      className={cn(
                        "block truncate rounded border px-1 py-0.5 text-[10px] leading-tight",
                        toneFor(evento.item, todayKey, evento),
                      )}
                    >
                      {relationName(evento.item.cliente) || "Comissão"}
                      {evento.parcelaTotal > 1
                        ? ` · ${evento.parcelaNumero}/${evento.parcelaTotal}`
                        : ""}
                    </span>
                  ))}
                  {dayItems.length > 2 ? (
                    <span className="text-[10px] text-muted-foreground">
                      +{dayItems.length - 2}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Cada dia mostra a parcela no vencimento ou, se já estiver paga, na
          data do pagamento. Vermelho = vencido e ainda não pago.
        </p>
      </div>

      <aside className={cn(SOFT_SURFACE, "p-4")}>
        <p className="text-sm font-semibold">
          {selected.toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "2-digit",
            month: "long",
          })}
        </p>
        <p className="mb-3 text-xs text-muted-foreground">
          {selectedItems.length === 0
            ? "Nenhuma comissão neste dia."
            : `${selectedItems.length} previsão(ões)`}
        </p>
        <ul className="space-y-2">
          {selectedItems.map((evento) => (
            <li key={evento.key}>
              <button
                type="button"
                onClick={() => onOpen(evento.item)}
                className="w-full rounded-xl border p-3 text-left hover:bg-muted/40"
              >
                <p className="truncate text-sm font-medium">
                  {relationName(evento.item.cliente)}
                  {evento.parcelaTotal > 1
                    ? ` · ${evento.parcelaNumero}/${evento.parcelaTotal}`
                    : ""}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {relationName(evento.item.empreendimento)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {evento.paga && evento.dataPagamento
                    ? `Pago em ${formatDate(evento.dataPagamento)}`
                    : evento.vencimento
                      ? `Vencimento ${formatDate(evento.vencimento)}`
                      : "Sem previsão"}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    className={statusBadgeClass(
                      evento.paga ? "paga" : evento.item.status,
                    )}
                  >
                    {evento.paga
                      ? "Paga"
                      : evento.dateKey < todayKey
                        ? "Atrasada"
                        : statusLabel(evento.item.status)}
                  </Badge>
                  <span
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      hideValues && "blur-sm select-none",
                    )}
                  >
                    {brl(evento.valor)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export type ComissaoVista = "calendario" | "tabela";
