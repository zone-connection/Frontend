import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { FLOW_BAR_GRADIENTS, type FlowBarTone } from "@/components/flow-bar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  META_TIPO_LABEL,
  metaTitulo,
  type Meta,
  type MetaTipo,
} from "@/lib/metas-api";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  LayoutGrid,
  LayoutList,
  Target,
  Trophy,
  TrendingUp,
} from "lucide-react";

type CorretorGrupo = {
  id: string;
  nome: string;
  equipe: string;
  metas: Meta[];
};

function money(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatValor(tipo: MetaTipo | null, valor: number) {
  if (tipo === "vgv") return money(valor);
  return valor.toLocaleString("pt-BR");
}

function rotulos(tipo: MetaTipo | null) {
  if (tipo === "vgv") {
    return {
      previsto: "VGV previsto",
      realizado: "VGV realizado",
      falta: "Falta atingir",
      atingimento: "Atingimento",
    };
  }
  if (tipo === "vendas") {
    return {
      previsto: "Vendas previstas",
      realizado: "Vendas realizadas",
      falta: "Falta atingir",
      atingimento: "Atingimento",
    };
  }
  if (tipo === "documentacoes") {
    return {
      previsto: "Documentações previstas",
      realizado: "Documentações realizadas",
      falta: "Falta atingir",
      atingimento: "Atingimento",
    };
  }
  const nome = tipo ? META_TIPO_LABEL[tipo] : "Meta";
  return {
    previsto: `${nome} previsto`,
    realizado: `${nome} realizado`,
    falta: "Falta atingir",
    atingimento: "Atingimento",
  };
}

function statusDe(percentual: number) {
  if (percentual >= 100) {
    return { label: "Meta atingida", tone: "text-[#067647] bg-[#CFF6E0]", bar: "bg-[#12B76A]", ring: "#12B76A" };
  }
  if (percentual >= 70) {
    return { label: "No prazo", tone: "text-[#067647] bg-[#CFF6E0]", bar: "bg-[#F79009]", ring: "#F79009" };
  }
  if (percentual >= 40) {
    return { label: "Em andamento", tone: "text-[#B54708] bg-[#FFE4C4]", bar: "bg-[#F79009]", ring: "#F79009" };
  }
  return { label: "Atenção", tone: "text-[#C01048] bg-[#FFD6DE]", bar: "bg-[#F04464]", ring: "#F04464" };
}

function soma(metas: Meta[]) {
  const previsto = metas.reduce((acc, meta) => acc + meta.valor, 0);
  const realizado = metas.reduce((acc, meta) => acc + meta.atual, 0);
  const falta = Math.max(0, previsto - realizado);
  const percentual =
    previsto <= 0 ? 0 : Math.min(100, Math.round((realizado / previsto) * 100));
  return { previsto, realizado, falta, percentual };
}

function tipoUnico(metas: Meta[]): MetaTipo | null {
  const tipos = [...new Set(metas.map((meta) => meta.tipo))];
  return tipos.length === 1 ? tipos[0] : null;
}

export function MetasDesempenho({
  metas,
  vista,
  onVista,
  onEdit,
}: {
  metas: Meta[];
  vista: "cards" | "tabela";
  onVista: (vista: "cards" | "tabela") => void;
  onEdit: (meta: Meta) => void;
}) {
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const tipo = tipoUnico(metas);
  const labels = rotulos(tipo);
  const imobiliaria = metas.filter((meta) => meta.escopo === "imobiliaria");
  const base = imobiliaria.length > 0 ? imobiliaria : metas.filter((meta) => meta.escopo === "corretor");
  const totais = soma(base.length > 0 ? base : metas);

  const corretores = useMemo(() => {
    const map = new Map<string, CorretorGrupo>();
    for (const meta of metas) {
      if (meta.escopo !== "corretor" || !meta.corretorId || !meta.corretor) continue;
      const atual = map.get(meta.corretorId) ?? {
        id: meta.corretorId,
        nome: meta.corretor.name,
        equipe: meta.corretor.equipe?.name ?? "Sem equipe",
        metas: [],
      };
      atual.metas.push(meta);
      map.set(meta.corretorId, atual);
    }
    return [...map.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [metas]);

  const equipes = useMemo(() => {
    const map = new Map<string, Meta[]>();
    for (const meta of metas) {
      if (meta.escopo !== "corretor") continue;
      const nome = meta.corretor?.equipe?.name ?? "Sem equipe";
      const lista = map.get(nome) ?? [];
      lista.push(meta);
      map.set(nome, lista);
    }
    return [...map.entries()].map(([nome, itens]) => ({ nome, ...soma(itens) }));
  }, [metas]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi className="border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1]" iconClass="bg-[#F79009]" icon={<TrendingUp className="size-4" />} label={labels.previsto} value={<AnimatedNumber value={totais.previsto} format={tipo === "vgv" ? "currency" : "number"} />} />
        <Kpi className="border-[#8ED9B0] bg-gradient-to-br from-[#CFF6E0] to-[#F3FBF6]" iconClass="bg-[#12B76A]" icon={<CheckCircle2 className="size-4" />} label={labels.realizado} value={<AnimatedNumber value={totais.realizado} format={tipo === "vgv" ? "currency" : "number"} />} />
        <Kpi className="border-[#F5B8C4] bg-gradient-to-br from-[#FFD6DE] to-[#FFF6F7]" iconClass="bg-[#F04464]" icon={<AlertTriangle className="size-4" />} label={labels.falta} value={<AnimatedNumber value={totais.falta} format={tipo === "vgv" ? "currency" : "number"} />} />
        <Kpi className="border-[#F5C48A] bg-gradient-to-br from-[#FFE4C4] to-[#FFF8F1]" iconClass="bg-[#F79009]" icon={<Trophy className="size-4" />} label={labels.atingimento} value={<AnimatedNumber value={totais.percentual} format="percent" />} />
      </div>

      <div>
        <Barra percentual={totais.percentual} />
        {tipo == null && metas.length > 1 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Há mais de um tipo de meta neste filtro. Escolha um tipo para ver valores na mesma unidade.
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
      <section className="space-y-3">
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Desempenho por corretor</h2>
            <div className="inline-flex rounded-full bg-primary/10 p-0.5">
              <Button type="button" size="sm" variant={vista === "cards" ? "default" : "ghost"} className="h-8 rounded-full" onClick={() => onVista("cards")}>
                <LayoutGrid className="size-3.5" />
                Cards
              </Button>
              <Button type="button" size="sm" variant={vista === "tabela" ? "default" : "ghost"} className="h-8 rounded-full" onClick={() => onVista("tabela")}>
                <LayoutList className="size-3.5" />
                Lista
              </Button>
            </div>
          </header>
          {corretores.length === 0 ? (
            <p className="px-4 py-8 text-sm text-muted-foreground">Nenhuma meta de corretor neste filtro.</p>
          ) : vista === "cards" ? (
            <div className="grid gap-4 md:grid-cols-2">
              {corretores.map((grupo) => {
                const item = soma(grupo.metas);
                const status = statusDe(item.percentual);
                return (
                  <article key={grupo.id} className="rounded-2xl border bg-card p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-12 place-items-center rounded-full bg-[#F79009] text-sm font-semibold text-white">
                          {iniciais(grupo.nome)}
                        </span>
                        <div>
                          <p className="font-semibold leading-tight">{grupo.nome}</p>
                          <p className="text-xs text-muted-foreground">Corretor · {grupo.equipe}</p>
                        </div>
                      </div>
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium", status.tone)}>
                        {status.label}
                      </span>
                    </div>
                    <div className="mt-4 flex items-end gap-4">
                      <div className="grid flex-1 grid-cols-3 gap-2 text-sm">
                        <Metrica label="Meta" value={<AnimatedNumber value={item.previsto} format={tipo === "vgv" ? "currency" : "number"} />} />
                        <Metrica label="Realizado" value={<AnimatedNumber value={item.realizado} format={tipo === "vgv" ? "currency" : "number"} />} />
                        <Metrica label="Falta" value={<AnimatedNumber value={item.falta} format={tipo === "vgv" ? "currency" : "number"} />} />
                      </div>
                      <Anel percentual={item.percentual} cor={status.ring} />
                    </div>
                    <div className="mt-3">
                      <Barra percentual={item.percentual} mostrarNumero={false} />
                    </div>
                    <div className="mt-2 flex justify-end">
                      <button type="button" className="text-xs font-medium text-primary" onClick={() => grupo.metas[0] && onEdit(grupo.metas[0])}>
                        Ver detalhes →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Corretor</th>
                    <th className="px-3 py-2 font-medium">Meta</th>
                    <th className="px-3 py-2 font-medium">Realizado</th>
                    <th className="px-3 py-2 font-medium">Progresso</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {corretores.map((grupo) => {
                    const item = soma(grupo.metas);
                    const aberto = Boolean(abertos[grupo.id]);
                    return (
                      <Fragment key={grupo.id}>
                        <tr className="border-b">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="grid size-8 place-items-center rounded-full bg-[#079ED4] text-[10px] font-semibold text-white">
                                {iniciais(grupo.nome)}
                              </span>
                              <span>
                                <span className="block font-medium">{grupo.nome}</span>
                                <span className="block text-xs text-muted-foreground">{grupo.equipe}</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3">{formatValor(tipo, item.previsto)}</td>
                          <td className="px-3 py-3">{formatValor(tipo, item.realizado)}</td>
                          <td className="min-w-44 px-3 py-3">
                            <Barra percentual={item.percentual} />
                          </td>
                          <td className="px-2 py-3">
                            <button
                              type="button"
                              aria-label={aberto ? "Ocultar realizado" : "Ver realizado"}
                              className="grid size-8 place-items-center rounded-full hover:bg-muted"
                              onClick={() =>
                                setAbertos((atual) => ({ ...atual, [grupo.id]: !atual[grupo.id] }))
                              }
                            >
                              <ChevronDown className={cn("size-4 transition", aberto && "rotate-180")} />
                            </button>
                          </td>
                        </tr>
                        {aberto ? (
                          <tr className="border-b bg-muted/30">
                            <td colSpan={5} className="px-4 py-3">
                              <p className="mb-2 text-xs font-medium text-muted-foreground">
                                {labels.realizado}
                              </p>
                              <ul className="space-y-1">
                                {grupo.metas.map((meta) => (
                                  <li key={meta.id} className="flex items-center justify-between gap-3 text-sm">
                                    <span>{metaTitulo(meta)}</span>
                                    <span className="text-muted-foreground">
                                      {formatValor(meta.tipo, meta.atual)} / {formatValor(meta.tipo, meta.valor)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </section>
      <aside className="rounded-2xl border bg-card p-4">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <Target className="size-4 text-primary" />
          Resumo por equipe
        </h2>
        <Donut percentual={totais.percentual} realizado={totais.realizado} falta={totais.falta} />
        <p className="mt-2 text-center text-xs text-muted-foreground">Atingimento geral</p>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-primary" />Realizado</span>
            <AnimatedNumber value={totais.realizado} format={tipo === "vgv" ? "currency" : "number"} />
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-muted" />Falta atingir</span>
            <AnimatedNumber value={totais.falta} format={tipo === "vgv" ? "currency" : "number"} />
          </li>
        </ul>
        {equipes.length > 0 ? (
          <ul className="mt-4 space-y-3 border-t pt-3">
            {equipes.map((equipe) => (
              <li key={equipe.nome} className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{equipe.nome}</span>
                  <span>Falta {formatValor(tipo, equipe.falta)}</span>
                </div>
                <Barra percentual={equipe.percentual} />
              </li>
            ))}
          </ul>
        ) : null}
      </aside>
      </div>
    </div>
  );
}

function tomDoAvanco(valor: number): { tone: FlowBarTone; cor: string } {
  if (valor >= 100) return { tone: "emerald", cor: "#059669" };
  if (valor >= 45) return { tone: "amber", cor: "#d97706" };
  return { tone: "rose", cor: "#e11d48" };
}

function Barra({ percentual, mostrarNumero = true }: { percentual: number; mostrarNumero?: boolean }) {
  const [valor, setValor] = useState(0);
  useEffect(() => {
    setValor(0);
    const frame = requestAnimationFrame(() => setValor(percentual));
    return () => cancelAnimationFrame(frame);
  }, [percentual]);
  const { tone, cor } = tomDoAvanco(percentual);
  const gradiente = FLOW_BAR_GRADIENTS[tone];
  return (
    <TooltipProvider delayDuration={200}>
    <Tooltip>
    <TooltipTrigger asChild>
    <div className="flex min-w-0 flex-1 cursor-help items-center gap-3">
      <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="funil-bar-flow absolute inset-0 opacity-70"
          style={{ backgroundImage: gradiente }}
        />
        <div
          className="funil-bar-flow absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${percentual === 0 ? 100 : Math.min(100, valor)}%`,
            backgroundImage: gradiente,
          }}
        />
      </div>
      {mostrarNumero ? (
        <span className="w-14 text-right text-sm font-semibold" style={{ color: cor }}>
          {percentual.toLocaleString("pt-BR")}%
        </span>
      ) : null}
    </div>
    </TooltipTrigger>
    <TooltipContent side="top" className="bg-white px-3 py-2 text-foreground shadow-md">
      <ul className="space-y-1.5 text-xs">
        <li className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-[#e11d48]" />
          <span>0% a 44%</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-[#d97706]" />
          <span>45% a 99%</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-[#059669]" />
          <span>100%</span>
        </li>
      </ul>
    </TooltipContent>
    </Tooltip>
    </TooltipProvider>
  );
}

function Donut({
  percentual,
  realizado,
  falta,
}: {
  percentual: number;
  realizado: number;
  falta: number;
}) {
  const total = realizado + falta;
  const r = 42;
  const circ = 2 * Math.PI * r;
  const realizadoLen = total <= 0 ? 0 : (realizado / total) * circ;
  return (
    <div className="relative mx-auto size-48">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E6EEF3" strokeWidth="14" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#079ED4"
          strokeWidth="14"
          strokeDasharray={`${realizadoLen} ${circ - realizadoLen}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xl font-bold">
          <AnimatedNumber value={percentual} format="percent" />
        </span>
      </div>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  className,
  iconClass,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  className?: string;
  iconClass: string;
}) {
  return (
    <article className={cn("rounded-2xl border p-4 shadow-sm", className)}>
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold">
        <span className={cn("grid size-8 place-items-center rounded-full text-white", iconClass)}>
          {icon}
        </span>
        {label}
      </div>
      <p className="text-2xl font-semibold">{value}</p>
    </article>
  );
}

function Anel({ percentual, cor }: { percentual: number; cor: string }) {
  const r = 18;
  const circ = 2 * Math.PI * r;
  const len = (Math.min(100, percentual) / 100) * circ;
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#F3E6D4" strokeWidth="5" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={cor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${len} ${circ - len}`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xs font-bold">
        {percentual}%
      </span>
    </div>
  );
}

function Metrica({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function iniciais(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("");
}
