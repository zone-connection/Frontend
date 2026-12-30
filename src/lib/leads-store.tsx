import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Lead, StageId } from "@/lib/crm-types";
import { getSession } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import {
  createLead,
  deleteLeadApi,
  deleteLeadsBulkApi,
  fetchLeadAssignees,
  fetchLeads,
  mapApiLead,
  notifyLeadsChanged,
  markLeadLostApi,
  markLeadsLostBulkApi,
  updateLeadApi,
  updateLeadStageApi,
  type CreateLeadInput,
  type LeadAssignee,
  type PaginatedLeads,
  type UpdateLeadInput,
} from "@/lib/leads-api";
import { prependLostLeadToCache, invalidateLostLeadsCache } from "@/lib/lost-leads-cache";
import {
  prependLostClienteToCache,
  invalidateLostClientesCache,
} from "@/lib/lost-clientes-cache";
import { useCatalog } from "@/lib/catalog-store";
import {
  etapasDoFunilParaAtraso,
  isStatusAprovadoLead,
  leadSaiDoAtraso,
  type EtapaAtrasoInput,
} from "@/lib/lead-atraso";
import { applyInatividadeThreshold } from "@/lib/lead-monitoramento";
import { createTempId } from "@/lib/utils";

function leadForaDoAtraso(lead: Lead, etapas: EtapaAtrasoInput[]): Lead {
  if (!lead.monitoramento || etapas.length === 0) return lead;
  const quieto = leadSaiDoAtraso({
    stage: lead.stage,
    etapas,
    aprovado: isStatusAprovadoLead(
      lead.documentacaoStatus1,
      lead.analise?.status,
    ),
    temAgendamento: (lead.agendamentos?.length ?? 0) > 0,
  });
  if (!quieto) return lead;
  return {
    ...lead,
    monitoramento: applyInatividadeThreshold(
      lead.monitoramento,
      0,
      "horas",
      { terminal: true },
    ),
  };
}

const LEGACY_STORAGE_KEY = "crm_mock_leads";
const LEADS_PAGE_SIZE = 200;
const LEADS_FETCH_CONCURRENCY = 2;

export type { LeadAssignee };

function leadsSignature(rows: Lead[]): string {
  return rows
    .map((lead) =>
      [
        lead.id,
        lead.stage,
        lead.corretorId ?? "",
        lead.equipeId ?? "",
        lead.prioridade ?? "",
        lead.baseFria ? 1 : 0,
        lead.origemBaseFria ? 1 : 0,
        lead.origemAtrasoLiberacao ?? "",
        lead.triagemOrigemHerdada ?? "",
        lead.roletaRedistribuido ? 1 : 0,
        lead.perdidoAt ?? "",
        lead.updatedAt ?? "",
        lead.monitoramento?.visual ?? "",
        lead.monitoramento?.nivel ?? "",
        lead.nome,
        lead.telefone ?? "",
      ].join("\u001f"),
    )
    .join("\u001e");
}

async function fetchRemainingLeadPages(totalPages: number) {
  if (totalPages <= 1) return [] as PaginatedLeads[];
  const pages: PaginatedLeads[] = new Array(totalPages - 1);
  let next = 2;
  const worker = async () => {
    while (next <= totalPages) {
      const page = next;
      next += 1;
      pages[page - 2] = await fetchLeads({
        page,
        limit: LEADS_PAGE_SIZE,
        sort: "created_desc",
      });
    }
  };
  await Promise.all(
    Array.from({ length: LEADS_FETCH_CONCURRENCY }, () => worker()),
  );
  return pages;
}

type LeadsContextValue = {
  leads: Lead[];
  loading: boolean;
  error: string | null;
  /** Usuários ativos para atribuição (vindo de GET /leads/assignees). */
  assignees: LeadAssignee[];
  refresh: (opts?: { silent?: boolean }) => Promise<void>;
  requestLeads: () => void;
  subscribeLive: () => () => void;
  resolveCorretorId: (nome: string) => string | undefined;
  addLead: (input: CreateLeadInput) => Promise<Lead>;
  updateLead: (
    id: string,
    patch: UpdateLeadInput & { corretor?: string },
  ) => Promise<Lead>;
  updateLeadStage: (
    id: string,
    stage: StageId,
    extra?: {
      construtoraId?: string;
      empreendimentoId?: string;
      omitTriagem?: boolean;
      temEntrada?: boolean;
      valorEntrada?: number | null;
      temFgts?: boolean;
      valorFgts?: number | null;
      temDependente?: boolean;
    },
  ) => Promise<Lead>;
  applyLead: (lead: Lead) => void;
  /** Marca como perdido (sai das listas operacionais). */
  markLeadLost: (id: string, motivo: string) => Promise<void>;
  /** Soft-delete em lote (um request por até 500 ids). */
  markLeadsLost: (ids: string[], motivo: string) => Promise<{
    updated: number;
    skipped: number;
  }>;
  /** Exclusão definitiva (admin). */
  deleteLead: (id: string) => Promise<void>;
  /** Exclusão definitiva em lote (admin). */
  deleteLeads: (ids: string[]) => Promise<{
    deleted: number;
    failed: number;
  }>;
};

const LeadsContext = createContext<LeadsContextValue | null>(null);

function clearLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function todayLabel(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function buildOptimisticLead(
  input: CreateLeadInput,
  assignees: LeadAssignee[],
): Lead {
  const session = getSession();
  const assumeProprio =
    !input.corretorId &&
    (session?.role === "corretor" || session?.role === "treinee");
  const corretorId =
    input.corretorId ?? (assumeProprio ? (session?.id ?? null) : null);
  const assignee = corretorId
    ? assignees.find((a) => a.id === corretorId)
    : null;

  return {
    id: createTempId(),
    tipo: input.tipo === "cliente" ? "cliente" : "lead",
    nome: input.nome,
    telefone: input.telefone,
    email: input.email,
    origem: input.origem,
    interesse: input.interesse,
    cidade: input.cidade,
    bairro: input.bairro,
    corretor: assignee?.name ?? (assumeProprio ? (session?.name ?? "—") : "—"),
    corretorId,
    equipeId: input.equipeId ?? null,
    stage: input.stage ?? "novo",
    prioridade: input.prioridade ?? "Média",
    renda: input.renda ?? null,
    tipoRenda: input.tipoRenda ?? null,
    estadoCivil: input.estadoCivil ?? null,
    cpf: input.cpf ?? null,
    rg: input.rg ?? null,
    endereco: input.endereco ?? null,
    cep: input.cep ?? null,
    orcamentoMax: input.orcamentoMax ?? null,
    quartosMin: input.quartosMin ?? null,
    vagasMin: input.vagasMin ?? null,
    updatedAt: todayLabel(),
    tags: input.tags ?? [],
  };
}

export function LeadsProvider({ children }: { children: ReactNode }) {
  const { funnelStages } = useCatalog();
  const etapasAtraso = useMemo(
    () =>
      etapasDoFunilParaAtraso(
        funnelStages.map((stage) => ({
          slug: stage.id,
          label: stage.name,
          papel: stage.papel,
          sortOrder: stage.sortOrder,
        })),
      ),
    [funnelStages],
  );
  const [leads, setLeads] = useState<Lead[]>([]);
  const [assignees, setAssignees] = useState<LeadAssignee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wanted, setWanted] = useState(false);
  const [liveWatchers, setLiveWatchers] = useState(0);
  const lostIdsRef = useRef(new Set<string>());
  const refreshSeq = useRef(0);
  const leadsSigRef = useRef("");
  const assigneesSigRef = useRef("");
  const inflightRef = useRef(false);

  const withoutLost = useCallback(
    (rows: Lead[]) => rows.filter((lead) => !lostIdsRef.current.has(lead.id)),
    [],
  );

  const refresh = useCallback(async (opts?: { silent?: boolean }) => {
    if (opts?.silent && inflightRef.current) return;
    const seq = ++refreshSeq.current;
    inflightRef.current = true;
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const pageSize = LEADS_PAGE_SIZE;
      const [first, team] = await Promise.all([
        fetchLeads({ page: 1, limit: pageSize, sort: "created_desc" }),
        fetchLeadAssignees(),
      ]);
      if (seq !== refreshSeq.current) return;
      const totalPages = Math.max(1, first.meta.totalPages);
      const rest = await fetchRemainingLeadPages(totalPages);
      if (seq !== refreshSeq.current) return;
      const all = [...first.data];
      for (const page of rest) all.push(...(page?.data ?? []));
      const seen = new Set<string>();
      const unique = all.filter((row) => {
        if (seen.has(row.id)) return false;
        seen.add(row.id);
        return true;
      });
      const nextLeads = withoutLost(unique.map(mapApiLead));
      const nextSig = leadsSignature(nextLeads);
      const teamSorted = [...team].sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR"),
      );
      const nextTeamSig = teamSorted
        .map((a) => `${a.id}:${a.name}:${a.role ?? ""}`)
        .join("|");
      if (nextTeamSig !== assigneesSigRef.current) {
        assigneesSigRef.current = nextTeamSig;
        setAssignees(teamSorted);
      }
      if (nextSig !== leadsSigRef.current) {
        leadsSigRef.current = nextSig;
        setLeads(nextLeads);
        if (opts?.silent) notifyLeadsChanged();
      }
      setLoading(false);
    } catch (err) {
      if (seq !== refreshSeq.current) return;
      const message =
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar os leads.";
      setError(message);
      setLoading(false);
    } finally {
      if (seq === refreshSeq.current) inflightRef.current = false;
    }
  }, [withoutLost]);

  const requestLeads = useCallback(() => {
    setWanted(true);
  }, []);

  const subscribeLive = useCallback(() => {
    setLiveWatchers((n) => n + 1);
    return () => setLiveWatchers((n) => Math.max(0, n - 1));
  }, []);

  useEffect(() => {
    clearLegacyStorage();
  }, []);

  useEffect(() => {
    if (!wanted) return;
    void refresh();
  }, [wanted, refresh]);

  useEffect(() => {
    if (!wanted) return;
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void refresh({ silent: true });
    };
    const timer = window.setInterval(tick, 5000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [wanted, refresh]);

  const resolveCorretorId = useCallback(
    (nome: string) => assignees.find((a) => a.name === nome)?.id,
    [assignees],
  );

  const addLead = useCallback(
    async (input: CreateLeadInput) => {
      const optimistic = buildOptimisticLead(input, assignees);
      setLeads((prev) => [optimistic, ...prev]);

      try {
        const created = await createLead(input);
        const mapped = mapApiLead(created);
        setLeads((prev) =>
          prev.map((l) => (l.id === optimistic.id ? mapped : l)),
        );
        return mapped;
      } catch (err) {
        setLeads((prev) => prev.filter((l) => l.id !== optimistic.id));
        throw err;
      }
    },
    [assignees],
  );

  const updateLead = useCallback(
    async (id: string, patch: UpdateLeadInput & { corretor?: string }) => {
      const { corretor, corretorId, equipeId, createdAt, ...rest } = patch;
      const body: UpdateLeadInput = {
        ...rest,
        ...(createdAt !== undefined ? { createdAt } : {}),
      };

      if (corretorId !== undefined) {
        body.corretorId = corretorId;
      } else if (corretor) {
        const resolved = resolveCorretorId(corretor);
        if (resolved) body.corretorId = resolved;
      }
      if (equipeId !== undefined) {
        body.equipeId = equipeId;
      }

      const previous = leads.find((l) => l.id === id);
      if (previous) {
        const assigneeName =
          body.corretorId != null
            ? (assignees.find((a) => a.id === body.corretorId)?.name ??
              previous.corretor)
            : body.corretorId === null
              ? "—"
              : corretor
                ? corretor
                : previous.corretor;

        setLeads((prev) =>
          prev.map((l) =>
            l.id === id
              ? {
                  ...l,
                  ...rest,
                  ...(createdAt ? { createdAt } : {}),
                  ...(body.corretorId !== undefined
                    ? { corretorId: body.corretorId, corretor: assigneeName }
                    : {}),
                  ...(body.equipeId !== undefined
                    ? { equipeId: body.equipeId }
                    : {}),
                  ...(corretor && body.corretorId === undefined
                    ? { corretor }
                    : {}),
                  updatedAt: todayLabel(),
                }
              : l,
          ),
        );
      }

      try {
        const updated = await updateLeadApi(id, body);
        const mapped = mapApiLead(updated);
        setLeads((prev) => prev.map((l) => (l.id === id ? mapped : l)));
        return mapped;
      } catch (err) {
        if (previous) {
          setLeads((prev) => prev.map((l) => (l.id === id ? previous : l)));
        }
        throw err;
      }
    },
    [assignees, leads, resolveCorretorId],
  );

  const updateLeadStage = useCallback(
    async (
      id: string,
      stage: StageId,
      extra?: {
        construtoraId?: string;
        empreendimentoId?: string;
        omitTriagem?: boolean;
      },
    ) => {
      const previous = leads.find((l) => l.id === id);
      setLeads((prev) =>
        prev.map((l) =>
          l.id === id ? { ...l, stage, updatedAt: todayLabel() } : l,
        ),
      );

      try {
        const updated = await updateLeadStageApi(id, stage, extra);
        const mapped = mapApiLead(updated);
        setLeads((prev) => prev.map((l) => (l.id === id ? mapped : l)));
        return mapped;
      } catch (err) {
        if (previous) {
          setLeads((prev) => prev.map((l) => (l.id === id ? previous : l)));
        }
        throw err;
      }
    },
    [leads],
  );

  const applyLead = useCallback((lead: Lead) => {
    setLeads((prev) => {
      const index = prev.findIndex((item) => item.id === lead.id);
      if (index < 0) return [lead, ...prev];
      const next = prev.slice();
      next[index] = lead;
      return next;
    });
  }, []);

  const markLeadLost = useCallback(async (id: string, motivo: string) => {
    let previous: Lead | undefined;
    lostIdsRef.current.add(id);
    setLeads((prev) => {
      previous = prev.find((l) => l.id === id);
      return prev.filter((l) => l.id !== id);
    });

    try {
      const api = await markLeadLostApi(id, motivo);
      if (api.tipo === "cliente") {
        prependLostClienteToCache(api);
      } else {
        prependLostLeadToCache(api);
      }
    } catch (err) {
      lostIdsRef.current.delete(id);
      if (previous) {
        setLeads((prev) => [previous!, ...prev]);
      }
      throw err;
    }
  }, []);

  const markLeadsLost = useCallback(async (ids: string[], motivo: string) => {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return { updated: 0, skipped: 0 };
    const drop = new Set(unique);
    for (const id of unique) lostIdsRef.current.add(id);
    const removed: Lead[] = [];
    setLeads((prev) => {
      const keep: Lead[] = [];
      for (const l of prev) {
        if (drop.has(l.id)) removed.push(l);
        else keep.push(l);
      }
      return keep;
    });

    try {
      const result = await markLeadsLostBulkApi(unique, motivo);
      invalidateLostLeadsCache();
      invalidateLostClientesCache();
      const done = new Set(result.ids);
      for (const id of unique) {
        if (!done.has(id)) lostIdsRef.current.delete(id);
      }
      if (result.skipped > 0) {
        const restore = removed.filter((l) => !done.has(l.id));
        if (restore.length > 0) {
          setLeads((prev) => [...restore, ...prev]);
        }
      }
      return { updated: result.updated, skipped: result.skipped };
    } catch (err) {
      for (const id of unique) lostIdsRef.current.delete(id);
      setLeads((prev) => {
        const existing = new Set(prev.map((l) => l.id));
        return [...removed.filter((l) => !existing.has(l.id)), ...prev];
      });
      throw err;
    }
  }, []);

  const deleteLead = useCallback(async (id: string) => {
    let previous: Lead | undefined;
    setLeads((prev) => {
      previous = prev.find((l) => l.id === id);
      return prev.filter((l) => l.id !== id);
    });

    try {
      await deleteLeadApi(id);
    } catch (err) {
      if (previous) {
        setLeads((prev) => [previous!, ...prev]);
      }
      throw err;
    }
  }, []);

  const deleteLeads = useCallback(async (ids: string[]) => {
    const unique = [...new Set(ids)];
    let removed: Lead[] = [];
    setLeads((prev) => {
      removed = prev.filter((l) => unique.includes(l.id));
      return prev.filter((l) => !unique.includes(l.id));
    });

    try {
      const result = await deleteLeadsBulkApi(unique);
      if (result.failedIds.length > 0) {
        const failed = new Set(result.failedIds);
        const restore = removed.filter((l) => failed.has(l.id));
        if (restore.length > 0) {
          setLeads((prev) => [...restore, ...prev]);
        }
      }
      return { deleted: result.deleted, failed: result.failedIds.length };
    } catch (err) {
      setLeads((prev) => {
        const existing = new Set(prev.map((l) => l.id));
        return [...removed.filter((l) => !existing.has(l.id)), ...prev];
      });
      throw err;
    }
  }, []);

  const leadsVisiveis = useMemo(
    () => leads.map((lead) => leadForaDoAtraso(lead, etapasAtraso)),
    [leads, etapasAtraso],
  );

  const value = useMemo(
    () => ({
      leads: leadsVisiveis,
      loading,
      error,
      assignees,
      refresh,
      requestLeads,
      subscribeLive,
      resolveCorretorId,
      addLead,
      updateLead,
      updateLeadStage,
      applyLead,
      markLeadLost,
      markLeadsLost,
      deleteLead,
      deleteLeads,
    }),
    [
      leadsVisiveis,
      loading,
      error,
      assignees,
      refresh,
      requestLeads,
      subscribeLive,
      resolveCorretorId,
      addLead,
      updateLead,
      updateLeadStage,
      applyLead,
      markLeadLost,
      markLeadsLost,
      deleteLead,
      deleteLeads,
    ],
  );

  return (
    <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>
  );
}

function useLeadsContext() {
  const ctx = useContext(LeadsContext);
  if (!ctx) throw new Error("useLeads must be used within LeadsProvider");
  return ctx;
}

/** Lê o store sem disparar o carregamento paginado de todos os contatos. */
export function useLeadsSnapshot() {
  return useLeadsContext();
}

export function useLeads() {
  const ctx = useLeadsContext();
  useEffect(() => {
    ctx.requestLeads();
  }, [ctx.requestLeads]);
  return ctx;
}

/** Recarrega a lista a cada 5s enquanto a tela estiver visível. */
export function useLiveLeads() {
  const ctx = useLeads();
  useEffect(() => ctx.subscribeLive(), [ctx.subscribeLive]);
  return ctx;
}
