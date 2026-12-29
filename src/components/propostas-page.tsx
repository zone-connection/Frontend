import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { PageHeader } from "@/components/app-shell";
import { DocumentosPanel } from "@/components/documentos-panel";
import { DashDonut, DashDonutLegend } from "@/components/dash-donut";
import { PagePanel, PanelLink } from "@/components/page-panel";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { lostLeadAvatarClass } from "@/components/lost-leads-lux";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DetailField,
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SkeletonTableRows } from "@/components/skeletons";
import { useDeferredLoading } from "@/hooks/use-deferred-loading";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TablePager } from "@/components/table-pager";
import { useTablePager } from "@/lib/use-table-pager";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getSession } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { brl, interessesAtivos, type Lead } from "@/lib/crm-types";
import {
  matchesPeriodoFiltro,
  PERIODO_OPTIONS,
  type PeriodoFiltro,
} from "@/lib/financeiro-mock";
import { canViewTeamData, isCorretorLike } from "@/lib/permissions";
import { sessionHasModuleVerb } from "@/lib/user-permissions";
import { TableSortSelect } from "@/components/table-sort-select";
import {
  DEFAULT_TABLE_SORT,
  sortByTableOrder,
  type TableSort,
} from "@/lib/table-sort";
import { useLeads } from "@/lib/leads-store";
import { CorPicker } from "@/components/cor-picker";
import { ColorSwatchButton } from "@/components/color-swatch-button";
import { catalogColorName } from "@/lib/catalog-colors";
import {
  CONSTRUTORA_CORES_PRESET,
  construtoraBadgeStyle,
  createConstrutora,
  fetchConstrutoras,
  type Construtora,
} from "@/lib/construtoras-api";
import {
  createEmpreendimento,
  fetchEmpreendimentos,
  type Empreendimento,
} from "@/lib/empreendimentos-api";
import { fetchEquipes, type Equipe } from "@/lib/equipes-api";
import {
  fetchDocumentacoes,
  type Documentacao,
} from "@/lib/documentacao-api";
import { fetchLeadById, fetchLeads, mapApiLead, type ApiLead } from "@/lib/leads-api";
import { withConjugePreview } from "@/lib/lead-conjuge-preview";
import {
  CAPTACAO_IMOVEL_TIPO_LABEL,
  fetchCaptacoes,
  type Captacao,
  type CaptacaoImovelTipo,
  type Imovel,
} from "@/lib/captacao-api";
import {
  addNegociacaoMovimento,
  createInteressadoUsado,
  createPropostaUsado,
  fetchInteressadosUsado,
  fetchPropostaUsado,
  fetchTodasPropostasUsado,
  fetchUsadosResponsaveis,
  fetchVendasUsado,
  PROPOSTA_STATUS_LABEL as USADO_PROPOSTA_STATUS_LABEL,
  updatePropostaUsado,
  VENDA_STATUS_LABEL,
  type InteressadoUsado,
  type NegociacaoOrigem,
  type PropostaUsado,
  type PropostaUsadoStatus,
  type VendaUsado,
} from "@/lib/imoveis-usados-api";
import {
  createProposta,
  deleteProposta,
  fetchEnderecoPorCep,
  fetchPropostas,
  formatPropostaDate,
  PROPOSTA_EVOLUCAO_OBSERVACAO,
  PROPOSTA_IGPM_TEXTO,
  PROPOSTA_INCC_TEXTO,
  PROPOSTA_INFORMATIVA_KEYS,
  PROPOSTA_LISTA_KEYS,
  PROPOSTA_SIMPLES_KEYS,
  PROPOSTA_STATUS_LABEL,
  propostaComposicaoTotal,
  propostaDiferenca,
  propostaStatusClass,
  propostaValorLiquido,
  rotuloPropostaVinculoCurto,
  updateProposta,
  vincularProposta,
  type CreatePropostaInput,
  type Proposta,
  type PropostaSimplesKey,
  type PropostaStatus,
} from "@/lib/propostas-api";
import {
  copiarLinkPropostaPublica,
  fetchPropostaHistorico,
  type PropostaHistoricoEvento,
} from "@/lib/proposta-publica-api";
import {
  downloadPropostaPdfCliente,
  downloadPropostaPdfCorretor,
  getPropostaMailtoUrl,
  getPropostaWhatsAppUrl,
  propostaWhatsAppDigits,
  sharePropostaPdfWhatsApp,
  type PropostaPdfBrand,
} from "@/lib/proposta-pdf";
import { useTenantTheme } from "@/lib/tenant-theme";
import {
  ordenarLinhasRelatorio,
  PropostaRelatorioSheet,
  type RelatorioLinha,
} from "@/components/proposta-relatorio-sheet";
import {
  carregarPropostaValoresOrdem,
  getPropostaValoresOrdem,
  INTERCALADAS_TIPO_LABEL,
  INTERCALADAS_TIPOS,
  labelValorProposta,
  type PropostaValorChave,
} from "@/lib/proposta-valores-ordem";
import { PropostaVinculosPanel } from "@/components/proposta-vinculos-panel";
import {
  formatPhone,
  isValidPhone,
  phoneDigits,
  PHONE_INVALID_MESSAGE,
  PHONE_PLACEHOLDER,
} from "@/lib/phone";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";
import { cn, digitsOnly, formatCep, formatCpfCnpj, formatRg } from "@/lib/utils";
import { FILTRO_CAMPO, FiltrosPainel } from "@/components/filtros-painel";
import {
  FILTER_BAR_SHELL,
  FILTER_CONTROL,
  FILTER_SEARCH_ICON,
} from "@/lib/filter-bar";
import {
  Building,
  Building2,
  CalendarDays,
  Users,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  Clock3,
  Copy,
  Download,
  Eye,
  FileText,
  Handshake,
  Home,
  Loader2,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  Share2,
  Trash2,
  UserRound,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";


function initialsNome(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

type OrigemProposta = "todos" | "lancamento" | "usado";

type PropostaUsadoLista = PropostaUsado & {
  interessado: PropostaUsado["interessado"] & { telefone?: string | null };
  responsavel: PropostaUsado["responsavel"] & {
    equipe?: { id: string; name: string } | null;
  };
  vendaUsado?: {
    id: string;
    imovel: {
      titulo?: string;
      cidade?: string;
      bairro?: string;
      logradouro?: string;
      numero?: string;
      fotoUrl?: string | null;
      tipo?: string;
      id?: string;
    };
  };
};

type LinhaLista =
  | {
      kind: "lancamento";
      id: string;
      nome: string;
      createdAt: string;
      proposta: Proposta;
    }
  | {
      kind: "usado";
      id: string;
      nome: string;
      createdAt: string;
      proposta: PropostaUsadoLista;
    };

function usadoCombinaStatus(
  status: PropostaUsadoStatus,
  filtro: PropostaStatus | "todos",
) {
  if (filtro === "todos") return true;
  if (filtro === "negociacao") return status === "em_analise";
  if (filtro === "expirada") return false;
  return status === filtro;
}

function classeStatusUsado(status: PropostaUsadoStatus) {
  if (status === "em_analise") return propostaStatusClass("negociacao");
  if (status === "cancelada") return propostaStatusClass("expirada");
  return propostaStatusClass(status);
}

const STATUS_OPTIONS: { value: PropostaStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos os status" },
  { value: "rascunho", label: "Rascunho" },
  { value: "enviada", label: "Enviada" },
  { value: "negociacao", label: "Em negociação" },
  { value: "aceita", label: "Aceita" },
  { value: "recusada", label: "Recusada" },
  { value: "expirada", label: "Expirada" },
];

type ParcelaGrupo = {
  quantidade: string;
  valor: string;
  data: string;
};

type ParcelasForm = ParcelaGrupo & {
  extras: ParcelaGrupo[];
};

type PropostaFormSection =
  | "usuario"
  | "endereco"
  | "imovel"
  | "valores"
  | "despesas";

type FormState = {
  leadId: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteCpf: string;
  clienteRg: string;
  clienteRgOrgaoEmissor: string;
  clienteDataNascimento: string;
  clienteNacionalidade: string;
  clienteEstadoCivil: string;
  clienteRegimeBens: string;
  clienteDataCasamento: string;
  clienteNomePai: string;
  clienteNomeMae: string;
  clienteRenda: string;
  clienteTelefoneFixo: string;
  clienteEmail: string;
  clienteEnderecoResidencial: string;
  clienteBairroResidencial: string;
  clienteCidadeResidencial: string;
  clienteUfResidencial: string;
  clienteCepResidencial: string;
  clienteCobrancaResidencial: boolean | null;
  clienteEmpregador: string;
  clienteProfissao: string;
  clienteEnderecoComercial: string;
  clienteBairroComercial: string;
  clienteCidadeComercial: string;
  clienteUfComercial: string;
  clienteCepComercial: string;
  clienteCobrancaComercial: boolean | null;
  clienteSite: string;
  clienteTelefoneComercial1: string;
  clienteTelefoneComercial2: string;
  proponente2Nome: string;
  proponente2Telefone: string;
  proponente2Email: string;
  proponente2Cpf: string;
  proponente2Rg: string;
  proponente2EstadoCivil: string;
  proponente2Renda: string;
  proponente2TipoRenda: string;
  construtoraId: string;
  empreendimentoId: string;
  vinculoImovelId: string;
  unidade: string;
  corretorId: string;
  valor: string;
  sinais: string[];
  sinaisDatas: string[];
  sinaisNomes: string[];
  apartado: string;
  preChaves: ParcelasForm;
  posChaves: ParcelasForm;
  intercaladas: ParcelasForm;
  intercaladasTipo: string;
  fgts: string;
  moraBem: string;
  mcmv: string;
  parcelaCaixa: string;
  financiamento: string;
  desconto: string;
  itbi: string;
  itbiGratis: boolean;
  registro: string;
  registroGratis: boolean;
  tac: string;
  tacGratis: boolean;
  escritura: string;
  escrituraGratis: boolean;
  taxaEngenharia: string;
  taxaEngenhariaGratis: boolean;
  propostaUsado: boolean;
  evolucaoParcelas: string;
  evolucaoInicial: string;
  evolucaoFinal: string;
  status: PropostaStatus;
  validade: string;
  observacao: string;
};

const emptyParcelas = (): ParcelasForm => ({
  quantidade: "",
  valor: "",
  data: "",
  extras: [],
});

const emptyForm = (): FormState => ({
  leadId: "",
  clienteNome: "",
  clienteTelefone: "",
  clienteCpf: "",
  clienteRg: "",
  clienteRgOrgaoEmissor: "",
  clienteDataNascimento: "",
  clienteNacionalidade: "",
  clienteEstadoCivil: "",
  clienteRegimeBens: "",
  clienteDataCasamento: "",
  clienteNomePai: "",
  clienteNomeMae: "",
  clienteRenda: "",
  clienteTelefoneFixo: "",
  clienteEmail: "",
  clienteEnderecoResidencial: "",
  clienteBairroResidencial: "",
  clienteCidadeResidencial: "",
  clienteUfResidencial: "",
  clienteCepResidencial: "",
  clienteCobrancaResidencial: null,
  clienteEmpregador: "",
  clienteProfissao: "",
  clienteEnderecoComercial: "",
  clienteBairroComercial: "",
  clienteCidadeComercial: "",
  clienteUfComercial: "",
  clienteCepComercial: "",
  clienteCobrancaComercial: null,
  clienteSite: "",
  clienteTelefoneComercial1: "",
  clienteTelefoneComercial2: "",
  proponente2Nome: "",
  proponente2Telefone: "",
  proponente2Email: "",
  proponente2Cpf: "",
  proponente2Rg: "",
  proponente2EstadoCivil: "",
  proponente2Renda: "",
  proponente2TipoRenda: "",
  construtoraId: "",
  empreendimentoId: "",
  vinculoImovelId: "",
  unidade: "",
  corretorId: "",
  valor: "",
  sinais: [""],
  sinaisDatas: [""],
  sinaisNomes: [""],
  apartado: "",
  preChaves: emptyParcelas(),
  posChaves: emptyParcelas(),
  intercaladas: emptyParcelas(),
  intercaladasTipo: "",
  fgts: "",
  moraBem: "",
  mcmv: "",
  parcelaCaixa: "",
  financiamento: "",
  desconto: "",
  itbi: "",
  itbiGratis: false,
  registro: "",
  registroGratis: false,
  tac: "",
  tacGratis: false,
  escritura: "",
  escrituraGratis: false,
  taxaEngenharia: "",
  taxaEngenhariaGratis: false,
  propostaUsado: false,
  evolucaoParcelas: "",
  evolucaoInicial: "",
  evolucaoFinal: "",
  status: "rascunho",
  validade: "",
  observacao: "",
});

function rotuloImovelForm(imovel: Imovel) {
  const endereco = [imovel.logradouro, imovel.numero].filter(Boolean).join(", ");
  const local = [imovel.bairro, imovel.cidade].filter(Boolean).join(" · ");
  return [endereco || imovel.titulo || "Imóvel", local].filter(Boolean).join(" — ");
}

function OptionalField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  onBlur,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "date" | "email";
  placeholder?: string;
  onBlur?: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
      />
    </div>
  );
}

function linhasIndividuais(
  descricao: string,
  values: number[],
  datas: string[] = [],
  nomes: string[] = [],
): RelatorioLinha[] {
  return values.flatMap((value, index) => {
    if (value <= 0) return [];
    const data = dataBr(datas[index]);
    const nome = nomes[index]?.trim();
    return [
      {
        qtd: "1",
        descricao: nome ? nome.toUpperCase() : descricao,
        valor: brl(value),
        subtotal: brl(value),
        chave: "entrada",
        ...(data ? { data } : {}),
      },
    ];
  });
}

function linhasAgrupadas(
  descricao: string,
  values: number[],
  datas: string[] = [],
  chave = "",
): RelatorioLinha[] {
  const grupos: Array<{ qtd: number; valor: number; data: string }> = [];
  values.forEach((value, index) => {
    if (value <= 0) return;
    const data = dataBr(datas[index]);
    const existente = grupos.find(
      (grupo) => grupo.valor === value && grupo.data === data,
    );
    if (existente) {
      existente.qtd += 1;
      return;
    }
    grupos.push({ qtd: 1, valor: value, data });
  });
  return grupos.map((grupo) => ({
    qtd: String(grupo.qtd),
    descricao,
    valor: brl(grupo.valor),
    subtotal: brl(grupo.qtd * grupo.valor),
    chave,
    ...(grupo.data ? { data: grupo.data } : {}),
  }));
}

function linhaDeLista(
  descricao: string,
  values: number[],
): RelatorioLinha | null {
  if (!values.length) return null;
  const resumo = parcelasResumo(values);
  return {
    qtd: String(resumo.quantidade),
    descricao,
    valor: resumo.equal ? brl(resumo.valorUnitario) : "Valores variados",
    subtotal: brl(resumo.subtotal),
  };
}

function linhasDoFormulario(form: FormState): RelatorioLinha[] {
  const linhas: RelatorioLinha[] = [];
  linhas.push(
    ...(() => {
      const sinais = sinaisPreenchidos(form);
      return linhasIndividuais(
        labelValorProposta("entrada").toUpperCase(),
        sinais.valores,
        sinais.datas,
        sinais.nomes,
      );
    })(),
  );
  for (const key of PROPOSTA_SIMPLES_KEYS) {
    if (key === "entrada" || key === "parcelaCaixa") continue;
    const value = moneyOrZero(form[key]);
    if (value <= 0) continue;
    linhas.push({
      qtd: "1",
      descricao: labelValorProposta(key as PropostaValorChave).toUpperCase(),
      valor: brl(value),
      subtotal: brl(value),
      chave: key,
    });
  }
  for (const key of PROPOSTA_LISTA_KEYS) {
    const descricao = labelValorProposta(
      key as PropostaValorChave,
      form.intercaladasTipo,
    ).toUpperCase();
    const values = expandParcelas(form[key]);
    if (key === "intercaladas" || key === "preChaves" || key === "posChaves") {
      linhas.push(
        ...linhasAgrupadas(descricao, values, expandDatas(form[key]), key),
      );
      continue;
    }
    const linha = linhaDeLista(descricao, values);
    if (linha) linhas.push(linha);
  }
  return ordenarLinhasRelatorio(linhas);
}

function PropostaFormPreview({
  form,
  total,
  companyName,
  logoUrl,
  codigo,
  data,
  subtitulo,
  accent,
  usado,
  segundoProponente,
}: {
  form: FormState;
  total: number;
  companyName: string;
  logoUrl?: string | null;
  codigo: string;
  data: string;
  subtitulo: string;
  accent?: string | null;
  usado?: boolean;
  segundoProponente?: string | null;
}) {
  const desconto = moneyOrZero(form.desconto);
  const negociado = Math.max(0, moneyOrZero(form.valor) - desconto);

  return (
    <aside className="flex h-full min-h-0 flex-col gap-2">
      <div className="shrink-0">
        <div className="text-sm font-semibold">Prévia do relatório</div>
        <div className="text-xs text-muted-foreground">
          Atualizada enquanto você preenche
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
      <PropostaRelatorioSheet
        companyName={companyName}
        logoUrl={logoUrl}
        codigo={codigo}
        data={data}
        clienteNome={form.clienteNome}
        segundoProponente={segundoProponente}
        subtituloImobiliaria={subtitulo}
        linhas={linhasDoFormulario(form)}
        total={total}
        desconto={desconto}
        valorNegociado={negociado}
        parcelaCaixa={moneyOrZero(form.parcelaCaixa) || null}
        despesas={{
          itbi: parseMoney(form.itbi),
          itbiGratis: form.itbiGratis,
          registro: parseMoney(form.registro),
          registroGratis: form.registroGratis,
          tac: parseMoney(form.tac),
          tacGratis: form.tacGratis,
          escritura: parseMoney(form.escritura),
          escrituraGratis: form.escrituraGratis,
          taxaEngenharia: parseMoney(form.taxaEngenharia),
          taxaEngenhariaGratis: form.taxaEngenhariaGratis,
          propostaUsado: usado || form.propostaUsado,
          evolucaoParcelas: parseQuantidade(form.evolucaoParcelas) || null,
          evolucaoInicial: parseMoney(form.evolucaoInicial),
          evolucaoFinal: parseMoney(form.evolucaoFinal),
        }}
        accent={accent}
      />
      </div>
    </aside>
  );
}

function parseMoney(raw: string): number | null {
  return parseOptionalMoneyInput(raw);
}

function moneyOrZero(raw: string): number {
  return parseMoney(raw) ?? 0;
}

function parseQuantidade(raw: string): number {
  const n = Number.parseInt(raw.replace(/\D/g, ""), 10);
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.min(n, 360);
}

function valoresPositivos(valores: string[]): number[] {
  return valores
    .map((raw) => parseMoney(raw))
    .filter((n): n is number => n != null && n > 0);
}

function parcelasSubtotal(p: ParcelasForm): number {
  return expandParcelas(p).reduce((sum, n) => sum + n, 0);
}

function expandGrupo(grupo: ParcelaGrupo): number[] {
  const q = parseQuantidade(grupo.quantidade);
  const v = parseMoney(grupo.valor);
  if (!q || v == null || v <= 0) return [];
  return Array.from({ length: q }, () => v);
}

function expandParcelas(p: ParcelasForm): number[] {
  return [p, ...p.extras].flatMap(expandGrupo);
}

function sinaisNumeros(valores: string[]): number[] {
  return valoresPositivos(valores);
}

function sinaisSalvos(p: {
  sinais?: number[] | null;
  entrada: number | null;
}): number[] {
  return p.sinais?.length ? p.sinais : p.entrada != null ? [p.entrada] : [];
}

function toSinaisForm(p: {
  sinais?: number[] | null;
  entrada: number | null;
}): string[] {
  const lista = sinaisSalvos(p);
  return lista.length ? lista.map((n) => formatMoneyInput(n)) : [""];
}

function toSinaisDatas(p: {
  sinais?: number[] | null;
  entrada: number | null;
  sinaisDatas?: string[] | null;
}): string[] {
  const lista = sinaisSalvos(p);
  if (!lista.length) return [""];
  return lista.map((_, index) => dataIso(p.sinaisDatas?.[index]));
}

function toSinaisNomes(p: {
  sinais?: number[] | null;
  entrada: number | null;
  sinaisNomes?: string[] | null;
}): string[] {
  const lista = sinaisSalvos(p);
  if (!lista.length) return [""];
  return lista.map((_, index) => p.sinaisNomes?.[index] ?? "");
}

function sinaisPreenchidos(form: FormState) {
  const valores: number[] = [];
  const datas: string[] = [];
  const nomes: string[] = [];
  form.sinais.forEach((raw, index) => {
    const valor = parseMoney(raw);
    if (valor == null || valor <= 0) return;
    valores.push(valor);
    datas.push(dataIso(form.sinaisDatas[index]));
    nomes.push((form.sinaisNomes[index] ?? "").trim().slice(0, 80));
  });
  return { valores, datas, nomes };
}

function expandDatas(p: ParcelasForm): string[] {
  return [p, ...p.extras].flatMap((grupo) =>
    expandGrupo(grupo).map(() => dataIso(grupo.data)),
  );
}

function formComposicaoTotal(form: FormState): number {
  const simples = PROPOSTA_SIMPLES_KEYS.reduce((sum, key) => {
    if (
      PROPOSTA_INFORMATIVA_KEYS.includes(
        key as (typeof PROPOSTA_INFORMATIVA_KEYS)[number],
      )
    ) {
      return sum;
    }
    if (key === "entrada") {
      return sum + sinaisNumeros(form.sinais).reduce((a, n) => a + n, 0);
    }
    return sum + moneyOrZero(form[key as Exclude<PropostaSimplesKey, "entrada">]);
  }, 0);
  const listas = PROPOSTA_LISTA_KEYS.reduce(
    (sum, key) => sum + parcelasSubtotal(form[key]),
    0,
  );
  return simples + listas;
}

function dataIso(raw: string | null | undefined): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
}

function dataBr(raw: string | null | undefined): string {
  const iso = dataIso(raw);
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function agruparParcelas(values: number[], datas: string[] = []): ParcelaGrupo[] {
  const grupos: Array<{ quantidade: number; valor: number; data: string }> = [];
  values.forEach((value, index) => {
    const data = dataIso(datas[index]);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.valor === value && ultimo.data === data) {
      ultimo.quantidade += 1;
    } else {
      grupos.push({ quantidade: 1, valor: value, data });
    }
  });
  return grupos.map((grupo) => ({
    quantidade: String(grupo.quantidade),
    valor: formatMoneyInput(grupo.valor),
    data: grupo.data,
  }));
}

function toParcelasForm(
  values: number[] | null | undefined,
  datas?: string[] | null,
): ParcelasForm {
  if (!values?.length) return emptyParcelas();
  const [primeiro, ...extras] = agruparParcelas(values, datas ?? []);
  return { ...primeiro, extras };
}

function parcelasResumo(values: number[]) {
  const subtotal = values.reduce((sum, n) => sum + n, 0);
  const equal = values.every((n) => n === values[0]);
  return {
    quantidade: values.length,
    valorUnitario: values[0] ?? 0,
    equal,
    subtotal,
  };
}

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

function equipeName(p: Proposta): string {
  return p.lead?.equipe?.name ?? "—";
}

function isUsableLeadEmail(email?: string | null): boolean {
  const n = (email ?? "").trim().toLowerCase();
  if (!n || !n.includes("@")) return false;
  return (
    !n.endsWith("@sem-email.local") && !n.endsWith("@sememail.local")
  );
}

function pickDocumentacaoDoLead(
  docs: Documentacao[],
  leadId: string,
): Documentacao | undefined {
  const ofLead = docs.filter((d) => d.leadId === leadId);
  return ofLead.find((d) => d.vgv != null && d.vgv > 0) ?? ofLead[0];
}

function conjugeAtivo(lead: {
  temConjuge?: boolean;
  conjuge?: Lead["conjuge"];
}) {
  return lead.temConjuge === true && Boolean(lead.conjuge);
}

function camposProponente2DoLead(lead: {
  temConjuge?: boolean;
  conjuge?: Lead["conjuge"];
}) {
  const conjuge = conjugeAtivo(lead) ? lead.conjuge : null;
  return {
    proponente2Nome: conjuge?.nome?.trim() || "",
    proponente2Telefone: conjuge?.telefone ? formatPhone(conjuge.telefone) : "",
    proponente2Email: isUsableLeadEmail(conjuge?.email)
      ? conjuge!.email!.trim()
      : "",
    proponente2Cpf: conjuge?.cpf?.trim() ? formatCpfCnpj(conjuge.cpf) : "",
    proponente2Rg: conjuge?.rg?.trim() ? formatRg(conjuge.rg) : "",
    proponente2EstadoCivil: conjuge?.estadoCivil?.trim() || "",
    proponente2Renda:
      conjuge?.renda != null ? formatMoneyInput(conjuge.renda) : "",
    proponente2TipoRenda: conjuge?.tipoRenda?.trim() || "",
  };
}

function patchUsadoFromLead(
  current: ReturnType<typeof usadoFormVazio>,
  lead: {
    id: string;
    nome: string;
    telefone?: string | null;
    email?: string | null;
    cpf?: string | null;
    rg?: string | null;
    endereco?: string | null;
    bairro?: string | null;
    cidade?: string | null;
    cep?: string | null;
    estadoCivil?: string | null;
    renda?: number | null;
    temConjuge?: boolean;
    conjuge?: Lead["conjuge"];
    corretor?: { name: string; creci?: string | null } | null;
  },
) {
  const atual = withConjugePreview(lead);
  const conjuge = conjugeAtivo(atual) ? atual.conjuge : null;
  return {
    ...current,
    leadId: lead.id,
    nome: lead.nome ?? current.nome,
    telefone: lead.telefone ?? current.telefone,
    email: lead.email ?? current.email,
    cpf: lead.cpf ?? current.cpf,
    identidade: lead.rg ?? current.identidade,
    endereco: lead.endereco ?? current.endereco,
    bairro: lead.bairro ?? current.bairro,
    cidade: lead.cidade ?? current.cidade,
    cep: lead.cep ?? current.cep,
    estadoCivil: lead.estadoCivil ?? current.estadoCivil,
    renda:
      lead.renda != null ? formatMoneyInput(lead.renda) : current.renda,
    corretorCreci: lead.corretor?.creci
      ? `${lead.corretor.name}${lead.corretor.creci ? ` ${lead.corretor.creci}` : ""}`
      : current.corretorCreci,
    conjugeNome: conjuge?.nome?.trim() || "",
    conjugeTelefone: conjuge?.telefone ? formatPhone(conjuge.telefone) : "",
    conjugeEmail: conjuge?.email?.trim() || "",
    conjugeCpf: conjuge?.cpf?.trim() ? formatCpfCnpj(conjuge.cpf) : "",
    conjugeIdentidade: conjuge?.rg?.trim() || "",
    conjugeEstadoCivil: conjuge?.estadoCivil?.trim() || "",
    conjugeRenda:
      conjuge?.renda != null ? formatMoneyInput(conjuge.renda) : "",
    conjugeProfissao: conjuge?.tipoRenda?.trim() || "",
    conjugeEndereco: "",
    conjugeBairro: "",
    conjugeCidade: "",
    conjugeCep: "",
    conjugeOrgao: "",
    conjugeNascimento: "",
    conjugeNacionalidade: "",
  };
}

function patchFormFromLead(
  current: FormState,
  lead: Lead,
  doc?: Documentacao,
): FormState {
  const vgv = doc?.vgv ?? lead.orcamentoMax ?? null;
  return {
    ...current,
    leadId: lead.id,
    ...camposProponente2DoLead(lead),
    clienteNome: lead.nome?.trim() || current.clienteNome,
    clienteTelefone: lead.telefone
      ? formatPhone(lead.telefone)
      : current.clienteTelefone,
    clienteEmail: isUsableLeadEmail(lead.email)
      ? lead.email.trim()
      : current.clienteEmail,
    clienteCpf: lead.cpf?.trim() ? formatCpfCnpj(lead.cpf) : current.clienteCpf,
    clienteRg: lead.rg?.trim() ? formatRg(lead.rg) : current.clienteRg,
    clienteEstadoCivil: lead.estadoCivil?.trim() || current.clienteEstadoCivil,
    clienteRenda:
      lead.renda != null ? formatMoneyInput(lead.renda) : current.clienteRenda,
    clienteEnderecoResidencial:
      lead.endereco?.trim() || current.clienteEnderecoResidencial,
    clienteBairroResidencial:
      lead.bairro?.trim() || current.clienteBairroResidencial,
    clienteCidadeResidencial:
      lead.cidade?.trim() || current.clienteCidadeResidencial,
    clienteCepResidencial: lead.cep?.trim()
      ? formatCep(lead.cep)
      : current.clienteCepResidencial,
    corretorId: lead.corretorId || current.corretorId,
    construtoraId:
      lead.construtoraId || doc?.construtoraId || current.construtoraId,
    empreendimentoId:
      lead.empreendimentoId ||
      interessesAtivos(lead.interesses)[0]?.empreendimentoId ||
      doc?.empreendimentoId ||
      current.empreendimentoId,
    valor: vgv != null ? formatMoneyInput(vgv) : current.valor,
    sinais:
      doc?.valorEntrada != null
        ? [formatMoneyInput(doc.valorEntrada)]
        : current.sinais,
    sinaisDatas: doc?.valorEntrada != null ? [""] : current.sinaisDatas,
    sinaisNomes: doc?.valorEntrada != null ? [""] : current.sinaisNomes,
    fgts:
      doc?.valorFgts != null ? formatMoneyInput(doc.valorFgts) : current.fgts,
  };
}

function leadPickerLabel(lead: Lead): string {
  const phone = lead.telefone ? formatPhone(lead.telefone) : "";
  return phone ? `${lead.nome} · ${phone}` : lead.nome;
}

function shareToast() {
  toast.message("Relatório visual baixado", {
    description:
      "Anexe o arquivo na conversa ou no e-mail que acabou de abrir.",
  });
}

function PropostaActionMenus({
  proposta,
  onView,
  onEdit,
  onDelete,
  onVincular,
  onRequestWhatsAppPhone,
  onOpenQr,
  brand,
  compact = false,
}: {
  proposta: Proposta;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onVincular?: () => void;
  onRequestWhatsAppPhone: (proposta: Proposta) => void;
  onOpenQr: (proposta: Proposta) => void;
  brand: PropostaPdfBrand;
  compact?: boolean;
}) {
  const handlePdfCliente = () => {
    void downloadPropostaPdfCliente(proposta, brand).then(() => {
      toast.success("Relatório visual baixado");
    });
  };

  const handlePdfCorretor = () => {
    void downloadPropostaPdfCorretor(proposta, brand).then(() => {
      toast.success("Ficha para assinatura baixada");
    });
  };

  const handleWhatsApp = () => {
    if (!propostaWhatsAppDigits(proposta.clienteTelefone)) {
      onRequestWhatsAppPhone(proposta);
      return;
    }
    void sharePropostaPdfWhatsApp(proposta, brand)
      .then((mode) => {
        if (mode === "fallback") shareToast();
      })
      .catch(() => toast.error("Não foi possível compartilhar o PDF."));
  };

  const handleEmail = () => {
    void downloadPropostaPdfCliente(proposta, brand).then(() => {
      window.location.href = getPropostaMailtoUrl(proposta);
      shareToast();
    });
  };

  const pdfItems = (
    <>
      <DropdownMenuItem onClick={handlePdfCliente}>
        Relatório visual
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handlePdfCorretor}>
        Ficha para assinatura
      </DropdownMenuItem>
    </>
  );

  const shareItems = (
    <>
      <DropdownMenuItem onClick={handleWhatsApp}>WhatsApp</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onOpenQr(proposta)}>
        QR Code do WhatsApp
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handleEmail}>E-mail</DropdownMenuItem>
    </>
  );

  if (compact) {
    return (
      <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Ações"
              title="Ações"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {onView && (
              <DropdownMenuItem onClick={onView}>
                <Eye className="h-4 w-4" />
                Visualizar
              </DropdownMenuItem>
            )}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Download className="h-4 w-4" />
                Baixar PDF
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>{pdfItems}</DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Share2 className="h-4 w-4" />
                Compartilhar
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>{shareItems}</DropdownMenuSubContent>
            </DropdownMenuSub>
            {onVincular && (
              <DropdownMenuItem onClick={onVincular}>
                <Link2 className="h-4 w-4" />
                Vincular imóvel
              </DropdownMenuItem>
            )}
            {proposta.vinculos?.some((v) => v.imovelId || v.imovel) && (
              <DropdownMenuItem
                onClick={() => {
                  const id =
                    proposta.vinculos?.find((v) => v.imovelId || v.imovel)
                      ?.imovelId ??
                    proposta.vinculos?.find((v) => v.imovel)?.imovel?.id;
                  if (!id) {
                    toast.error("Vincule um imóvel de captação ou usados.");
                    return;
                  }
                  void copiarLinkPropostaPublica(id)
                    .then(() => toast.success("Link da proposta copiado."))
                    .catch(() =>
                      toast.error("Não foi possível copiar o link."),
                    );
                }}
              >
                <Copy className="h-4 w-4" />
                Link da proposta
              </DropdownMenuItem>
            )}
            {onEdit && (
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="h-4 w-4" />
                Editar
              </DropdownMenuItem>
            )}
            {onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={onDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="outline">
            <Download className="h-4 w-4 mr-1" />
            Baixar PDF
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">{pdfItems}</DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="outline">
            <Share2 className="h-4 w-4 mr-1" />
            Compartilhar
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">{shareItems}</DropdownMenuContent>
      </DropdownMenu>

      {onVincular && (
        <Button type="button" size="sm" variant="outline" onClick={onVincular}>
          <Link2 className="h-4 w-4 mr-1" />
          Vincular
        </Button>
      )}
      {proposta.vinculos?.some((v) => v.imovelId || v.imovel) && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            const id =
              proposta.vinculos?.find((v) => v.imovelId || v.imovel)?.imovelId ??
              proposta.vinculos?.find((v) => v.imovel)?.imovel?.id;
            if (!id) {
              toast.error("Vincule um imóvel de captação ou usados.");
              return;
            }
            void copiarLinkPropostaPublica(id)
              .then(() => toast.success("Link da proposta copiado."))
              .catch(() => toast.error("Não foi possível copiar o link."));
          }}
        >
          <Copy className="h-4 w-4 mr-1" />
          Link da proposta
        </Button>
      )}

      {onEdit && (
        <Button type="button" size="sm" variant="outline" onClick={onEdit}>
          <Pencil className="h-4 w-4 mr-1" />
          Editar
        </Button>
      )}

      {onDelete && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Excluir
        </Button>
      )}
    </div>
  );
}

export type PropostaCadastroSeed = {
  nome?: string;
  leadId?: string;
  construtoraId?: string;
  empreendimentoId?: string;
  corretorId?: string;
  valor?: string;
};

const PropostaEmbedContext = createContext<{
  seed: PropostaCadastroSeed;
  onCreated: (proposta: Proposta) => void;
  onClose: () => void;
} | null>(null);

export function PropostaCadastroDialog({
  open,
  seed,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  seed: PropostaCadastroSeed;
  onOpenChange: (open: boolean) => void;
  onCreated: (proposta: Proposta) => void;
}) {
  if (!open) return null;
  return (
    <PropostaEmbedContext.Provider
      value={{
        seed,
        onCreated,
        onClose: () => onOpenChange(false),
      }}
    >
      <PropostasPage />
    </PropostaEmbedContext.Provider>
  );
}

function CampoUsado({
  label,
  value,
  onChange,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

type UsadoSecao = "proponente" | "conjuge" | "imovel" | "valores" | "despesas";

const USADO_SECOES: { id: UsadoSecao; label: string }[] = [
  { id: "proponente", label: "Proponente 01" },
  { id: "conjuge", label: "Proponente 02" },
  { id: "imovel", label: "Imóvel" },
  { id: "valores", label: "Valores" },
  { id: "despesas", label: "Despesas" },
];

const USADO_DESPESAS = [
  {
    valor: "escritura",
    gratis: "escrituraGratis",
    label: "Escritura (R$)",
  },
  {
    valor: "itbi",
    gratis: "itbiGratis",
    label: "ITBI (R$)",
  },
  {
    valor: "registro",
    gratis: "registroGratis",
    label: "Registro (R$)",
  },
  {
    valor: "taxaEngenharia",
    gratis: "taxaEngenhariaGratis",
    label: "Taxa de engenharia (R$)",
  },
  {
    valor: "tac",
    gratis: "tacGratis",
    label: "TAC (R$)",
  },
] as const;

function textoFichaUsado(
  ficha: Record<string, unknown> | null | undefined,
  key: string,
) {
  const value = ficha?.[key];
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function listaFichaUsado(
  ficha: Record<string, unknown> | null | undefined,
  key: string,
): unknown[] {
  const value = ficha?.[key];
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return value.split(",").map((item) => item.trim());
  }
}

function listaNumeroFichaUsado(
  ficha: Record<string, unknown> | null | undefined,
  key: string,
) {
  return listaFichaUsado(ficha, key)
    .map((item) => (typeof item === "number" ? item : Number(item)))
    .filter((item) => Number.isFinite(item) && item > 0);
}

function listaTextoFichaUsado(
  ficha: Record<string, unknown> | null | undefined,
  key: string,
) {
  return listaFichaUsado(ficha, key).map((item) =>
    typeof item === "string" ? item : "",
  );
}

function gratisFichaUsado(
  ficha: Record<string, unknown> | null | undefined,
  key: string,
) {
  const value = ficha?.[key];
  return value === true || value === "1" || value === "true";
}

function rotuloDespesaUsado(valor: string, gratis: boolean) {
  if (gratis) {
    const numero = parseOptionalMoneyInput(valor);
    return numero != null && numero > 0 ? `${brl(numero)} · Gratuito` : "Gratuito";
  }
  if (!valor.trim()) return "—";
  const numero = parseOptionalMoneyInput(valor);
  return numero != null ? brl(numero) : valor;
}

function formularioDoUsado(u: ReturnType<typeof usadoFormVazio>): FormState {
  const observacao = [
    u.observacoes,
    u.imovelDescricao ? `Imóvel: ${u.imovelDescricao}` : "",
    u.conjugeNome ? `Proponente 2: ${u.conjugeNome}` : "",
    u.corretorCreci ? `Corretor e CRECI: ${u.corretorCreci}` : "",
    u.localData ? `Local e data: ${u.localData}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return {
    ...emptyForm(),
    leadId: u.leadId,
    clienteNome: u.nome,
    clienteTelefone: u.telefone,
    clienteEmail: u.email,
    clienteCpf: u.cpf,
    clienteRg: u.identidade,
    clienteRgOrgaoEmissor: [u.identidadeUf, u.identidadeEmissao].filter(Boolean).join(" · "),
    clienteDataNascimento: u.nascimento,
    clienteNacionalidade: u.nacionalidade,
    clienteEstadoCivil: u.estadoCivil,
    clienteProfissao: u.profissao,
    clienteRenda: u.renda,
    clienteEnderecoResidencial: u.endereco,
    clienteBairroResidencial: u.bairro,
    clienteCidadeResidencial: u.cidade,
    clienteCepResidencial: u.cep,
    valor: u.valor,
    sinais: u.sinais,
    sinaisNomes: u.sinaisNomes,
    sinaisDatas: u.sinaisDatas,
    financiamento: u.financiamento,
    intercaladas: u.intercaladas,
    intercaladasTipo: u.intercaladasTipo,
    observacao,
    itbi: u.itbi,
    itbiGratis: u.itbiGratis,
    registro: u.registro,
    registroGratis: u.registroGratis,
    tac: u.tac,
    tacGratis: u.tacGratis,
    escritura: u.escritura,
    escrituraGratis: u.escrituraGratis,
    taxaEngenharia: u.taxaEngenharia,
    taxaEngenhariaGratis: u.taxaEngenhariaGratis,
    propostaUsado: true,
  };
}

function usadoFormVazio(responsavelId = "") {
  return {
    vendaId: "",
    leadId: "",
    responsavelId,
    nome: "",
    identidade: "",
    identidadeUf: "",
    endereco: "",
    bairro: "",
    cidade: "",
    cep: "",
    email: "",
    telefone: "",
    identidadeEmissao: "",
    cpf: "",
    nascimento: "",
    renda: "",
    nacionalidade: "",
    estadoCivil: "",
    profissao: "",
    conjugeNome: "",
    conjugeIdentidade: "",
    conjugeEndereco: "",
    conjugeBairro: "",
    conjugeCidade: "",
    conjugeCep: "",
    conjugeEmail: "",
    conjugeTelefone: "",
    conjugeOrgao: "",
    conjugeCpf: "",
    conjugeNascimento: "",
    conjugeRenda: "",
    conjugeNacionalidade: "",
    conjugeEstadoCivil: "",
    conjugeProfissao: "",
    imovelDescricao: "",
    sinais: [""] as string[],
    sinaisNomes: [""] as string[],
    sinaisDatas: [""] as string[],
    financiamento: "",
    intercaladas: emptyParcelas(),
    intercaladasTipo: "",
    valor: "",
    observacoes: "",
    corretorCreci: "",
    localData: "",
    escritura: "",
    escrituraGratis: false,
    itbi: "",
    itbiGratis: false,
    registro: "",
    registroGratis: false,
    taxaEngenharia: "",
    taxaEngenhariaGratis: false,
    tac: "",
    tacGratis: false,
  };
}

export function PropostasPage() {
  const navigate = useNavigate();
  const embed = useContext(PropostaEmbedContext);
  const routeSearch = useRouterState({
    select: (state) =>
      state.matches.find((match) => match.routeId === "/_app/propostas")
        ?.search as
        | { id?: string; origem?: "lancamento" | "usado"; lead?: string }
        | undefined,
  });
  const abrirId = routeSearch?.id;
  const origemSearch = routeSearch?.origem;
  const leadSearch = routeSearch?.lead;
  const origem: OrigemProposta = origemSearch ?? "todos";
  const user = getSession();
  const isManager = user ? canViewTeamData(user.role) : false;
  const isGerente = user?.role === "gerente";
  const propostaSoMinha =
    user?.role === "corretor" ||
    user?.role === "treinee" ||
    user?.role === "analista";
  const canCreateProposta = sessionHasModuleVerb(user, "propostas", "create");
  const canEditProposta = sessionHasModuleVerb(user, "propostas", "edit");
  const canDeleteProposta = sessionHasModuleVerb(user, "propostas", "delete");
  const canQuickCreateEmpreendimento = sessionHasModuleVerb(
    user,
    "imoveis",
    "create",
  );
  const { logoUrl, tenant } = useTenantTheme();
  const pdfBrand = useMemo<PropostaPdfBrand>(
    () => ({
      logoUrl,
      primaryColor: tenant?.primaryColor ?? null,
      company: tenant
        ? {
            name: tenant.name,
            documento: tenant.documento,
            creci: tenant.creci,
            email: tenant.email,
            telefone: tenant.telefone,
            endereco: tenant.endereco,
            cidade: tenant.cidade,
          }
        : null,
    }),
    [logoUrl, tenant],
  );
  const { leads, assignees } = useLeads();

  const [items, setItems] = useState<Proposta[]>([]);
  const [usadosPropostas, setUsadosPropostas] = useState<PropostaUsadoLista[]>(
    [],
  );
  const [usadoAberto, setUsadoAberto] = useState<PropostaUsadoLista | null>(
    null,
  );
  const [usadoCreateOpen, setUsadoCreateOpen] = useState(false);
  const [usadoSaving, setUsadoSaving] = useState(false);
  const [contatosProposta, setContatosProposta] = useState<ApiLead[]>([]);
  const [responsaveisUsado, setResponsaveisUsado] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [usadoSecao, setUsadoSecao] = useState<UsadoSecao>("proponente");
  const [usadoForm, setUsadoForm] = useState(usadoFormVazio);
  const [usadoImovelPickerOpen, setUsadoImovelPickerOpen] = useState(false);
  const [contraForm, setContraForm] = useState({
    valor: "",
    origem: "corretor" as NegociacaoOrigem,
    observacoes: "",
  });
  const [historico, setHistorico] = useState<PropostaHistoricoEvento[]>([]);
  const [construtoras, setConstrutoras] = useState<Construtora[]>([]);
  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [captacoesCatalogo, setCaptacoesCatalogo] = useState<Captacao[]>([]);
  const [usadosCatalogo, setUsadosCatalogo] = useState<VendaUsado[]>([]);
  const [imovelPickerOpen, setImovelPickerOpen] = useState(false);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [documentacoes, setDocumentacoes] = useState<Documentacao[]>([]);
  const [loading, setLoading] = useState(true);
  const showPropostaSkeleton = useDeferredLoading(
    loading && items.length === 0 && usadosPropostas.length === 0,
  );

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<TableSort>(DEFAULT_TABLE_SORT);
  const [periodo, setPeriodo] = useState<PeriodoFiltro>("tudo");
  const [status, setStatus] = useState<PropostaStatus | "todos">("todos");
  const [corretorId, setCorretorId] = useState("todos");
  const [equipeId, setEquipeId] = useState("todos");

  const [selected, setSelected] = useState<Proposta | null>(null);
  const [open, setOpen] = useState(false);
  const [leadPickerOpen, setLeadPickerOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    if (!embed) return;
    setFormMode("create");
    setEditingId(null);
    setFormSection("usuario");
    setForm({
      ...emptyForm(),
      clienteNome: embed.seed.nome ?? "",
      leadId: embed.seed.leadId ?? "",
      construtoraId: embed.seed.construtoraId ?? "",
      empreendimentoId: embed.seed.empreendimentoId ?? "",
      corretorId: embed.seed.corretorId ?? "",
      valor: embed.seed.valor ?? "",
    });
    setOpen(true);
    if (!embed.seed.leadId) return;
    void fetchLeadById(embed.seed.leadId)
      .then((api) => {
        setForm((current) => patchFormFromLead(current, mapApiLead(api)));
      })
      .catch(() => {
        /* mantém o que já veio do funil */
      });
  }, [
    embed?.seed.nome,
    embed?.seed.leadId,
    embed?.seed.construtoraId,
    embed?.seed.empreendimentoId,
    embed?.seed.corretorId,
    embed?.seed.valor,
  ]);
  const [formSection, setFormSection] =
    useState<PropostaFormSection>("usuario");
  const [saving, setSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [whatsAppTarget, setWhatsAppTarget] = useState<Proposta | null>(null);
  const [whatsAppPhone, setWhatsAppPhone] = useState("");
  const [qrTarget, setQrTarget] = useState<Proposta | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [vinculoTarget, setVinculoTarget] = useState<Proposta | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickNome, setQuickNome] = useState("");
  const [quickContato, setQuickContato] = useState("");
  const [quickCor, setQuickCor] = useState("");
  const [empOpen, setEmpOpen] = useState(false);
  const [empSaving, setEmpSaving] = useState(false);
  const [empNome, setEmpNome] = useState("");
  const [empCidade, setEmpCidade] = useState("");
  const [empCor, setEmpCor] = useState("");

  const corretorOptions = useMemo(() => {
    let list = assignees.filter((a) => !a.role || isCorretorLike(a.role));
    if (isGerente && user) {
      list = list.filter((a) => a.gerenteId === user.id);
    }
    return list;
  }, [assignees, isGerente, user]);

  useEffect(() => {
    if (!qrTarget) {
      setQrCodeUrl("");
      return;
    }
    const url = getPropostaWhatsAppUrl(qrTarget);
    if (!url) {
      setQrCodeUrl("");
      return;
    }
    void import("qrcode")
      .then((QRCode) =>
        QRCode.toDataURL(url, {
          width: 320,
          margin: 2,
          errorCorrectionLevel: "M",
        }),
      )
      .then(setQrCodeUrl)
      .catch(() => setQrCodeUrl(""));
  }, [qrTarget]);

  useEffect(() => {
    if (!abrirId) return;
    const found = items.find((item) => item.id === abrirId);
    if (found) setSelected(found);
  }, [abrirId, items]);

  useEffect(() => {
    if (!selected) {
      setHistorico([]);
      return;
    }
    void fetchPropostaHistorico(selected.id)
      .then(setHistorico)
      .catch(() => setHistorico([]));
  }, [selected?.id]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [propostas, , cons, emps, eqs, docs, caps, usados, propostasUsado] =
        await Promise.all([
        fetchPropostas().catch(() => [] as Proposta[]),
        carregarPropostaValoresOrdem().catch(() => undefined),
        fetchConstrutoras().catch(() => [] as Construtora[]),
        fetchEmpreendimentos().catch(() => [] as Empreendimento[]),
        isManager && !isGerente
          ? fetchEquipes().catch(() => [] as Equipe[])
          : Promise.resolve([] as Equipe[]),
        fetchDocumentacoes().catch(() => []),
        fetchCaptacoes().catch(() => [] as Captacao[]),
        fetchVendasUsado().catch(() => [] as VendaUsado[]),
        fetchTodasPropostasUsado().catch(() => [] as PropostaUsadoLista[]),
      ]);
      setItems(propostas);
      setUsadosPropostas(propostasUsado);
      setDocumentacoes(docs);
      setConstrutoras(cons);
      setEmpreendimentos(emps);
      setCaptacoesCatalogo(caps);
      setUsadosCatalogo(usados);
      setEquipes(eqs);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Falha ao carregar propostas.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [isManager]);

  const loadLookups = useCallback(async () => {
    const [cons, emps] = await Promise.all([
      fetchConstrutoras().catch(() => [] as Construtora[]),
      fetchEmpreendimentos().catch(() => [] as Empreendimento[]),
    ]);
    setConstrutoras(cons);
    setEmpreendimentos(emps);
  }, []);

  async function handleQuickCreate(e: FormEvent) {
    e.preventDefault();
    if (!canQuickCreateEmpreendimento) return;
    if (quickNome.trim().length < 2) {
      toast.error("Informe o nome da construtora.");
      return;
    }
    if (quickContato.trim() && !isValidPhone(quickContato)) {
      toast.error(PHONE_INVALID_MESSAGE);
      return;
    }
    setQuickSaving(true);
    try {
      const created = await createConstrutora({
        nome: quickNome.trim(),
        contato: quickContato.trim() || undefined,
        cor: quickCor.trim() || undefined,
      });
      await loadLookups();
      setForm((f) => ({
        ...f,
        construtoraId: created.id,
        empreendimentoId: "",
        vinculoImovelId: "",
      }));
      setQuickOpen(false);
      setQuickNome("");
      setQuickContato("");
      setQuickCor("");
      toast.success("Construtora criada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível criar.",
      );
    } finally {
      setQuickSaving(false);
    }
  }

  function openQuickEmpreendimento() {
    if (!form.construtoraId) {
      toast.error(
        "Selecione a construtora antes de cadastrar um empreendimento.",
      );
      return;
    }
    setEmpNome("");
    setEmpCidade("");
    setEmpCor("");
    setEmpOpen(true);
  }

  async function handleQuickCreateEmpreendimento(e: FormEvent) {
    e.preventDefault();
    if (!form.construtoraId) return;
    if (empNome.trim().length < 2) {
      toast.error("Informe o nome do empreendimento.");
      return;
    }
    setEmpSaving(true);
    try {
      const created = await createEmpreendimento({
        nome: empNome.trim(),
        construtoraId: form.construtoraId,
        cidade: empCidade.trim() || undefined,
        cor: empCor.trim() || undefined,
      });
      await loadLookups();
      setForm((f) => ({
        ...f,
        empreendimentoId: created.id,
        vinculoImovelId: "",
      }));
      setEmpOpen(false);
      toast.success("Empreendimento cadastrado e selecionado.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível cadastrar o empreendimento.",
      );
    } finally {
      setEmpSaving(false);
    }
  }

  useEffect(() => {
    void load();
  }, [load]);

  const captacoesUnicas = useMemo(() => {
    const vistos = new Set<string>();
    return captacoesCatalogo.filter((item) => {
      if (vistos.has(item.imovelId)) return false;
      vistos.add(item.imovelId);
      return true;
    });
  }, [captacoesCatalogo]);

  const imovelSelecionado = useMemo(() => {
    if (!form.vinculoImovelId) return null;
    const daCaptacao = captacoesUnicas.find(
      (item) => item.imovelId === form.vinculoImovelId,
    )?.imovel;
    if (daCaptacao) return { origem: "captacao" as const, imovel: daCaptacao };
    const daVenda = usadosCatalogo.find(
      (item) => item.imovel.id === form.vinculoImovelId,
    )?.imovel;
    if (daVenda) return { origem: "usado" as const, imovel: daVenda };
    return null;
  }, [form.vinculoImovelId, captacoesUnicas, usadosCatalogo]);

  const filteredEmpreendimentos = useMemo(() => {
    if (!form.construtoraId) return empreendimentos;
    return empreendimentos.filter(
      (e) => !e.construtoraId || e.construtoraId === form.construtoraId,
    );
  }, [empreendimentos, form.construtoraId]);

  const visibleLeads = useMemo(() => {
    if (!user) return [];
    const scoped =
      !isManager || propostaSoMinha
        ? leads.filter(
            (l) => l.corretorId === user.id || l.corretor === user.name,
          )
        : leads;
    return [...scoped].sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR"),
    );
  }, [leads, user, isManager, propostaSoMinha]);

  const selectedLead = useMemo(() => {
    if (!form.leadId) return null;
    return (
      visibleLeads.find((l) => l.id === form.leadId) ??
      leads.find((l) => l.id === form.leadId) ??
      null
    );
  }, [form.leadId, visibleLeads, leads]);

  const linhas = useMemo(() => {
    const q = search.trim().toLowerCase();
    const lancamentos: LinhaLista[] =
      origem === "usado"
        ? []
        : items
            .filter((p) => {
              if (!matchesPeriodoFiltro(p.createdAt, periodo)) return false;
              if (status !== "todos" && p.status !== status) return false;
              if (corretorId !== "todos" && p.corretorId !== corretorId)
                return false;
              if (equipeId !== "todos" && p.lead?.equipe?.id !== equipeId)
                return false;
              if (!q) return true;
              const hay = [
                p.clienteNome,
                p.clienteTelefone,
                p.empreendimento?.nome,
                p.construtora?.nome,
                p.unidade,
                p.corretor?.name,
                p.lead?.equipe?.name,
                "lançamento",
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
              return hay.includes(q);
            })
            .map((proposta) => ({
              kind: "lancamento" as const,
              id: proposta.id,
              nome: proposta.clienteNome,
              createdAt: proposta.createdAt,
              proposta,
            }));
    const usados: LinhaLista[] =
      origem === "lancamento"
        ? []
        : usadosPropostas
            .filter((p) => {
              if (!matchesPeriodoFiltro(p.createdAt, periodo)) return false;
              if (!usadoCombinaStatus(p.status, status)) return false;
              if (corretorId !== "todos" && p.responsavel.id !== corretorId)
                return false;
              if (equipeId !== "todos") return false;
              if (!q) return true;
              const imovel = p.vendaUsado?.imovel;
              const hay = [
                p.interessado.nome,
                p.responsavel.name,
                imovel?.titulo,
                imovel?.cidade,
                "usado",
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
              return hay.includes(q);
            })
            .map((proposta) => ({
              kind: "usado" as const,
              id: `usado-${proposta.id}`,
              nome: proposta.interessado.nome,
              createdAt: proposta.createdAt,
              proposta,
            }));
    return [...lancamentos, ...usados];
  }, [
    items,
    usadosPropostas,
    search,
    periodo,
    status,
    corretorId,
    equipeId,
    origem,
  ]);

  const sortedRows = useMemo(
    () =>
      sortByTableOrder(
        linhas,
        sort,
        (p) => p.nome,
        (p) => p.createdAt,
      ),
    [linhas, sort],
  );
  const pager = useTablePager(
    sortedRows,
    `${search}|${periodo}|${status}|${corretorId}|${equipeId}|${sort}|${origem}`,
  );

  const kpis = useMemo(() => {
    const total = linhas.length;
    const valorDe = (linha: LinhaLista) =>
      linha.kind === "lancamento"
        ? linha.proposta.valor
        : (linha.proposta.valorAtual ?? linha.proposta.valor);
    const valor = linhas.reduce((s, r) => s + valorDe(r), 0);
    const aceitas = linhas.filter((r) => r.proposta.status === "aceita");
    const emAberto = linhas.filter((r) =>
      r.kind === "lancamento"
        ? ["enviada", "negociacao", "rascunho"].includes(r.proposta.status)
        : ["enviada", "em_analise", "rascunho"].includes(r.proposta.status),
    );
    const recusadas = linhas.filter(
      (r) => r.proposta.status === "recusada",
    ).length;
    const decididas = linhas.filter((r) =>
      r.kind === "lancamento"
        ? ["aceita", "recusada", "expirada"].includes(r.proposta.status)
        : ["aceita", "recusada", "cancelada"].includes(r.proposta.status),
    ).length;
    const taxaAceite =
      total > 0 ? (aceitas.length / Math.max(decididas, 1)) * 100 : 0;
    return {
      total,
      valor,
      aceitas: aceitas.length,
      valorAceitas: aceitas.reduce((s, r) => s + valorDe(r), 0),
      emAberto: emAberto.length,
      recusadas,
      taxaAceite,
    };
  }, [linhas]);

  const formTotal = useMemo(() => formComposicaoTotal(form), [form]);
  const formValorLiquido = useMemo(
    () => Math.max(0, moneyOrZero(form.valor) - moneyOrZero(form.desconto)),
    [form.valor, form.desconto],
  );
  const formDiferenca = useMemo(
    () => formValorLiquido - formTotal,
    [formValorLiquido, formTotal],
  );
  const draftProposta = useMemo<Proposta>(() => {
    const construtora = construtoras.find(
      (item) => item.id === form.construtoraId,
    );
    const empreendimento = empreendimentos.find(
      (item) => item.id === form.empreendimentoId,
    );
    const corretor = corretorOptions.find(
      (item) => item.id === form.corretorId,
    );
    return {
      id: "preview",
      codigo: "PRÉVIA",
      leadId: form.leadId || null,
      clienteNome: form.clienteNome || "----",
      clienteTelefone: form.clienteTelefone
        ? phoneDigits(form.clienteTelefone)
        : null,
      clienteCpf: form.clienteCpf || null,
      clienteRg: form.clienteRg || null,
      clienteRgOrgaoEmissor: form.clienteRgOrgaoEmissor || null,
      clienteDataNascimento: form.clienteDataNascimento || null,
      clienteNacionalidade: form.clienteNacionalidade || null,
      clienteEstadoCivil: form.clienteEstadoCivil || null,
      clienteRegimeBens: form.clienteRegimeBens || null,
      clienteDataCasamento: form.clienteDataCasamento || null,
      clienteNomePai: form.clienteNomePai || null,
      clienteNomeMae: form.clienteNomeMae || null,
      clienteRenda: parseMoney(form.clienteRenda),
      clienteTelefoneFixo: form.clienteTelefoneFixo || null,
      clienteEmail: form.clienteEmail || null,
      clienteEnderecoResidencial: form.clienteEnderecoResidencial || null,
      clienteBairroResidencial: form.clienteBairroResidencial || null,
      clienteCidadeResidencial: form.clienteCidadeResidencial || null,
      clienteUfResidencial: form.clienteUfResidencial || null,
      clienteCepResidencial: form.clienteCepResidencial || null,
      clienteCobrancaResidencial: form.clienteCobrancaResidencial,
      clienteEmpregador: form.clienteEmpregador || null,
      clienteProfissao: form.clienteProfissao || null,
      clienteEnderecoComercial: form.clienteEnderecoComercial || null,
      clienteBairroComercial: form.clienteBairroComercial || null,
      clienteCidadeComercial: form.clienteCidadeComercial || null,
      clienteUfComercial: form.clienteUfComercial || null,
      clienteCepComercial: form.clienteCepComercial || null,
      clienteCobrancaComercial: form.clienteCobrancaComercial,
      clienteSite: form.clienteSite || null,
      clienteTelefoneComercial1: form.clienteTelefoneComercial1 || null,
      clienteTelefoneComercial2: form.clienteTelefoneComercial2 || null,
      construtoraId: form.construtoraId || null,
      empreendimentoId: form.empreendimentoId || null,
      unidade: form.unidade || null,
      corretorId: form.corretorId || null,
      autorId: user?.id ?? "preview",
      valor: moneyOrZero(form.valor),
      entrada: (() => {
        const sinais = sinaisNumeros(form.sinais);
        const total = sinais.reduce((sum, n) => sum + n, 0);
        return total > 0 ? total : null;
      })(),
      sinais: sinaisPreenchidos(form).valores,
      sinaisDatas: sinaisPreenchidos(form).datas,
      sinaisNomes: sinaisPreenchidos(form).nomes,
      apartado: parseMoney(form.apartado),
      preChaves: expandParcelas(form.preChaves),
      posChaves: expandParcelas(form.posChaves),
      intercaladas: expandParcelas(form.intercaladas),
      preChavesDatas: expandDatas(form.preChaves),
      posChavesDatas: expandDatas(form.posChaves),
      intercaladasDatas: expandDatas(form.intercaladas),
      intercaladasTipo: form.intercaladasTipo,
      fgts: parseMoney(form.fgts),
      moraBem: parseMoney(form.moraBem),
      mcmv: parseMoney(form.mcmv),
      parcelaCaixa: parseMoney(form.parcelaCaixa),
      financiamento: parseMoney(form.financiamento),
      desconto: parseMoney(form.desconto),
      itbi: parseMoney(form.itbi),
      itbiGratis: form.itbiGratis,
      registro: parseMoney(form.registro),
      registroGratis: form.registroGratis,
      tac: parseMoney(form.tac),
      evolucaoParcelas: parseQuantidade(form.evolucaoParcelas) || null,
      evolucaoInicial: parseMoney(form.evolucaoInicial),
      evolucaoFinal: parseMoney(form.evolucaoFinal),
      status: form.status,
      validade: form.validade || null,
      enviadaEm: null,
      observacao: form.observacao || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      autor: { id: user?.id ?? "preview", name: user?.name ?? "----" },
      corretor: corretor ? { id: corretor.id, name: corretor.name } : null,
      construtora: construtora
        ? { id: construtora.id, nome: construtora.nome, cor: construtora.cor }
        : null,
      empreendimento: empreendimento
        ? {
            id: empreendimento.id,
            nome: empreendimento.nome,
            cidade: empreendimento.cidade,
          }
        : imovelSelecionado
          ? {
              id: imovelSelecionado.imovel.id,
              nome: rotuloImovelForm(imovelSelecionado.imovel),
              cidade: imovelSelecionado.imovel.cidade || null,
            }
          : null,
      lead: null,
    };
  }, [
    construtoras,
    corretorOptions,
    empreendimentos,
    form,
    imovelSelecionado,
    user,
  ]);

  function openCreate() {
    setFormMode("create");
    setEditingId(null);
    setForm({
      ...emptyForm(),
      corretorId: propostaSoMinha ? user?.id ?? "" : "",
    });
    setFormSection("usuario");
    setOpen(true);
  }

  function setOrigem(next: OrigemProposta) {
    void navigate({
      to: "/propostas",
      search: {
        ...(abrirId ? { id: abrirId } : {}),
        ...(next === "todos" ? {} : { origem: next }),
      },
    });
  }

  async function openUsadoCreate() {
    setUsadoSecao("proponente");
    setUsadoForm(usadoFormVazio(user?.id ?? ""));
    setUsadoImovelPickerOpen(false);
    setUsadoCreateOpen(true);
    const [leads, responsaveis, captacoes, usados] = await Promise.all([
      fetchLeads({ tipo: "lead", page: 1, limit: 200, sort: "created_desc" }).catch(
        () => ({ data: [] as ApiLead[] }),
      ),
      fetchUsadosResponsaveis().catch(() => [] as Array<{ id: string; name: string }>),
      fetchCaptacoes().catch(() => [] as Captacao[]),
      fetchVendasUsado().catch(() => [] as VendaUsado[]),
    ]);
    const contatos = [...leads.data].sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR"),
    );
    setContatosProposta(contatos);
    setResponsaveisUsado(responsaveis);
    setCaptacoesCatalogo(captacoes);
    setUsadosCatalogo(usados);
  }

  async function interessadoDaPessoa(pessoa: {
    nome: string;
    telefone?: string | null;
    email?: string | null;
    cidade?: string | null;
    bairro?: string | null;
  }) {
    const digitos = (value: string) => value.replace(/\D/g, "");
    const telefone = digitos(pessoa.telefone);
    const nome = pessoa.nome.trim().toLocaleLowerCase("pt-BR");
    const existentes = await fetchInteressadosUsado().catch(
      () => [] as InteressadoUsado[],
    );
    const jaExiste =
      existentes.find(
        (item) => telefone && digitos(item.telefone) === telefone,
      ) ??
      existentes.find(
        (item) => item.nome.trim().toLocaleLowerCase("pt-BR") === nome,
      );
    if (jaExiste) return jaExiste.id;
    const criado = await createInteressadoUsado({
      nome: pessoa.nome.trim(),
      telefone: pessoa.telefone,
      email: pessoa.email,
      cidade: pessoa.cidade,
      bairros: pessoa.bairro,
    });
    return criado.id;
  }

  function propostaDoUsado(): Proposta {
    const base = formularioDoUsado(usadoForm);
    const venda = usadosCatalogo.find((item) => item.id === usadoForm.vendaId);
    const responsavel = responsaveisUsado.find(
      (item) => item.id === usadoForm.responsavelId,
    );
    const agora = new Date().toISOString();
    const texto = (value: string) => value.trim() || null;
    return {
      id: "preview",
      codigo: "PRÉVIA",
      leadId: base.leadId || null,
      clienteNome: base.clienteNome.trim() || "----",
      clienteTelefone: texto(base.clienteTelefone),
      clienteCpf: texto(base.clienteCpf),
      clienteRg: texto(base.clienteRg),
      clienteRgOrgaoEmissor: texto(base.clienteRgOrgaoEmissor),
      clienteDataNascimento: texto(base.clienteDataNascimento),
      clienteNacionalidade: texto(base.clienteNacionalidade),
      clienteEstadoCivil: texto(base.clienteEstadoCivil),
      clienteRegimeBens: null,
      clienteDataCasamento: null,
      clienteNomePai: null,
      clienteNomeMae: null,
      proponente2: usadoForm.conjugeNome.trim() || usadoForm.conjugeCpf.trim()
        ? {
            nome: usadoForm.conjugeNome.trim() || null,
            cpf: usadoForm.conjugeCpf.trim() || null,
            rg: usadoForm.conjugeIdentidade.trim() || null,
            rgOrgaoEmissor: usadoForm.conjugeOrgao.trim() || null,
            dataNascimento: usadoForm.conjugeNascimento.trim() || null,
            nacionalidade: usadoForm.conjugeNacionalidade.trim() || null,
            estadoCivil: usadoForm.conjugeEstadoCivil.trim() || null,
            renda: parseMoney(usadoForm.conjugeRenda),
            telefone: usadoForm.conjugeTelefone.trim() || null,
            email: usadoForm.conjugeEmail.trim() || null,
            profissao: usadoForm.conjugeProfissao.trim() || null,
            endereco: usadoForm.conjugeEndereco.trim() || null,
            bairro: usadoForm.conjugeBairro.trim() || null,
            cidade: usadoForm.conjugeCidade.trim() || null,
            cep: usadoForm.conjugeCep.trim() || null,
          }
        : null,
      clienteRenda: parseMoney(base.clienteRenda),
      clienteTelefoneFixo: null,
      clienteEmail: texto(base.clienteEmail),
      clienteEnderecoResidencial: texto(base.clienteEnderecoResidencial),
      clienteBairroResidencial: texto(base.clienteBairroResidencial),
      clienteCidadeResidencial: texto(base.clienteCidadeResidencial),
      clienteUfResidencial: null,
      clienteCepResidencial: texto(base.clienteCepResidencial),
      clienteCobrancaResidencial: null,
      clienteEmpregador: null,
      clienteProfissao: texto(base.clienteProfissao),
      clienteEnderecoComercial: null,
      clienteBairroComercial: null,
      clienteCidadeComercial: null,
      clienteUfComercial: null,
      clienteCepComercial: null,
      clienteCobrancaComercial: null,
      clienteSite: null,
      clienteTelefoneComercial1: null,
      clienteTelefoneComercial2: null,
      construtoraId: null,
      empreendimentoId: venda?.id ?? null,
      unidade: null,
      corretorId: usadoForm.responsavelId || null,
      autorId: user?.id ?? "preview",
      valor: moneyOrZero(base.valor),
      entrada: (() => {
        const total = sinaisNumeros(usadoForm.sinais).reduce((sum, n) => sum + n, 0);
        return total > 0 ? total : null;
      })(),
      sinais: sinaisPreenchidos(base).valores,
      sinaisDatas: sinaisPreenchidos(base).datas,
      sinaisNomes: sinaisPreenchidos(base).nomes,
      apartado: null,
      preChaves: [],
      posChaves: [],
      intercaladas: expandParcelas(usadoForm.intercaladas),
      intercaladasDatas: expandDatas(usadoForm.intercaladas),
      intercaladasTipo: usadoForm.intercaladasTipo,
      fgts: null,
      moraBem: null,
      mcmv: null,
      parcelaCaixa: null,
      financiamento: parseMoney(usadoForm.financiamento),
      desconto: null,
      itbi: parseMoney(usadoForm.itbi),
      itbiGratis: usadoForm.itbiGratis,
      registro: parseMoney(usadoForm.registro),
      registroGratis: usadoForm.registroGratis,
      tac: parseMoney(usadoForm.tac),
      tacGratis: usadoForm.tacGratis,
      escritura: parseMoney(usadoForm.escritura),
      escrituraGratis: usadoForm.escrituraGratis,
      taxaEngenharia: parseMoney(usadoForm.taxaEngenharia),
      taxaEngenhariaGratis: usadoForm.taxaEngenhariaGratis,
      propostaUsado: true,
      status: "rascunho",
      validade: null,
      enviadaEm: null,
      observacao: base.observacao.trim() || null,
      createdAt: agora,
      updatedAt: agora,
      autor: { id: user?.id ?? "preview", name: user?.name ?? "----" },
      corretor: responsavel
        ? { id: responsavel.id, name: responsavel.name }
        : null,
      construtora: null,
      empreendimento: venda
        ? {
            id: venda.id,
            nome: rotuloImovelForm(venda.imovel),
            cidade: venda.imovel.cidade || null,
          }
        : usadoForm.imovelDescricao.trim()
          ? {
              id: "preview-imovel",
              nome: usadoForm.imovelDescricao.trim(),
              cidade: null,
            }
          : null,
      lead: null,
    };
  }

  async function salvarPropostaUsado(e: FormEvent) {
    e.preventDefault();
    const valor = parseOptionalMoneyInput(usadoForm.valor);
    if (!usadoForm.responsavelId) {
      toast.error("Selecione o responsável.");
      return;
    }
    if (usadoForm.nome.trim().length < 2) {
      setUsadoSecao("proponente");
      toast.error("Informe o nome do proponente.");
      return;
    }
    const pessoa = contatosProposta.find((item) => item.id === usadoForm.leadId);
    if (valor == null || valor <= 0) {
      setUsadoSecao("valores");
      toast.error("Informe o valor total do imóvel.");
      return;
    }
    setUsadoSaving(true);
    try {
      const interessadoId = await interessadoDaPessoa({
        nome: usadoForm.nome.trim(),
        telefone: usadoForm.telefone || pessoa?.telefone,
        email: usadoForm.email || pessoa?.email,
        cidade: usadoForm.cidade || pessoa?.cidade,
        bairro: usadoForm.bairro || pessoa?.bairro,
      });
      const {
        vendaId: _venda,
        leadId: _lead,
        responsavelId: _resp,
        valor: _valor,
        ...fichaBruta
      } = usadoForm;
      const sinais = sinaisPreenchidos(formularioDoUsado(usadoForm));
      const entrada = sinais.valores.reduce((sum, item) => sum + item, 0);
      const ficha = Object.fromEntries(
        Object.entries(fichaBruta).flatMap(([chave, valor]) => {
          if (
            chave === "sinais" ||
            chave === "sinaisNomes" ||
            chave === "sinaisDatas" ||
            chave === "intercaladas" ||
            chave === "intercaladasTipo" ||
            chave === "financiamento"
          ) {
            return [];
          }
          if (typeof valor === "boolean") return [[chave, valor ? "1" : ""]];
          return [[chave, valor]];
        }),
      );
      ficha.sinais = JSON.stringify(sinais.valores);
      ficha.sinaisNomes = JSON.stringify(sinais.nomes);
      ficha.sinaisDatas = JSON.stringify(sinais.datas);
      ficha.intercaladas = JSON.stringify(expandParcelas(usadoForm.intercaladas));
      ficha.intercaladasDatas = JSON.stringify(expandDatas(usadoForm.intercaladas));
      ficha.intercaladasTipo = usadoForm.intercaladasTipo;
      ficha.financiamento = usadoForm.financiamento;
      await createPropostaUsado(usadoForm.vendaId || null, {
        interessadoId,
        responsavelId: usadoForm.responsavelId,
        valor,
        entrada: entrada > 0 ? entrada : undefined,
        valorFinanciamento:
          parseOptionalMoneyInput(usadoForm.financiamento) ?? undefined,
        observacoes: usadoForm.observacoes,
        ficha,
      });
      toast.success("Proposta de usado criada.");
      setUsadoCreateOpen(false);
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível criar a proposta.",
      );
    } finally {
      setUsadoSaving(false);
    }
  }

  async function abrirPropostaUsado(
    proposta: NonNullable<typeof usadoAberto>,
  ) {
    setUsadoAberto(proposta);
    setContraForm({ valor: "", origem: "corretor", observacoes: "" });
    if (!proposta.vendaUsado?.id) return;
    try {
      const full = await fetchPropostaUsado(
        proposta.vendaUsado.id,
        proposta.id,
      );
      setUsadoAberto({
        ...proposta,
        ...full,
        vendaUsado: proposta.vendaUsado,
      });
    } catch {
      /* a lista já mostra o essencial */
    }
  }

  async function alterarStatusUsado(statusProposta: PropostaUsadoStatus) {
    if (!usadoAberto?.vendaUsado?.id) return;
    try {
      const updated = await updatePropostaUsado(
        usadoAberto.vendaUsado.id,
        usadoAberto.id,
        { status: statusProposta },
      );
      const next = { ...usadoAberto, ...updated, vendaUsado: usadoAberto.vendaUsado };
      setUsadoAberto(next);
      setUsadosPropostas((prev) =>
        prev.map((item) => (item.id === next.id ? next : item)),
      );
      toast.success("Status atualizado.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar.",
      );
    }
  }

  async function registrarContraproposta(e: FormEvent) {
    e.preventDefault();
    if (!usadoAberto?.vendaUsado?.id) return;
    const valor = parseOptionalMoneyInput(contraForm.valor);
    if (valor == null || valor <= 0) {
      toast.error("Informe o valor da contraproposta.");
      return;
    }
    setUsadoSaving(true);
    try {
      const updated = await addNegociacaoMovimento(
        usadoAberto.vendaUsado.id,
        usadoAberto.id,
        {
          valor,
          origem: contraForm.origem,
          observacoes: contraForm.observacoes,
        },
      );
      const next = { ...usadoAberto, ...updated, vendaUsado: usadoAberto.vendaUsado };
      setUsadoAberto(next);
      setUsadosPropostas((prev) =>
        prev.map((item) => (item.id === next.id ? next : item)),
      );
      setContraForm({ valor: "", origem: "corretor", observacoes: "" });
      toast.success("Contraproposta registrada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível registrar.",
      );
    } finally {
      setUsadoSaving(false);
    }
  }

  function openEdit(p: Proposta) {
    setFormMode("edit");
    setEditingId(p.id);
    setFormSection("usuario");
    setForm({
      leadId: p.leadId ?? "",
      clienteNome: p.clienteNome,
      clienteTelefone: p.clienteTelefone ? formatPhone(p.clienteTelefone) : "",
      clienteCpf: p.clienteCpf ?? "",
      clienteRg: p.clienteRg ?? "",
      clienteRgOrgaoEmissor: p.clienteRgOrgaoEmissor ?? "",
      clienteDataNascimento: toDateInput(p.clienteDataNascimento),
      clienteNacionalidade: p.clienteNacionalidade ?? "",
      clienteEstadoCivil: p.clienteEstadoCivil ?? "",
      clienteRegimeBens: p.clienteRegimeBens ?? "",
      clienteDataCasamento: toDateInput(p.clienteDataCasamento),
      clienteNomePai: p.clienteNomePai ?? "",
      clienteNomeMae: p.clienteNomeMae ?? "",
      clienteRenda:
        p.clienteRenda != null ? formatMoneyInput(p.clienteRenda) : "",
      clienteTelefoneFixo: p.clienteTelefoneFixo ?? "",
      clienteEmail: p.clienteEmail ?? "",
      clienteEnderecoResidencial: p.clienteEnderecoResidencial ?? "",
      clienteBairroResidencial: p.clienteBairroResidencial ?? "",
      clienteCidadeResidencial: p.clienteCidadeResidencial ?? "",
      clienteUfResidencial: p.clienteUfResidencial ?? "",
      clienteCepResidencial: p.clienteCepResidencial ?? "",
      clienteCobrancaResidencial: p.clienteCobrancaResidencial,
      clienteEmpregador: p.clienteEmpregador ?? "",
      clienteProfissao: p.clienteProfissao ?? "",
      clienteEnderecoComercial: p.clienteEnderecoComercial ?? "",
      clienteBairroComercial: p.clienteBairroComercial ?? "",
      clienteCidadeComercial: p.clienteCidadeComercial ?? "",
      clienteUfComercial: p.clienteUfComercial ?? "",
      clienteCepComercial: p.clienteCepComercial ?? "",
      clienteCobrancaComercial: p.clienteCobrancaComercial,
      clienteSite: p.clienteSite ?? "",
      clienteTelefoneComercial1: p.clienteTelefoneComercial1 ?? "",
      clienteTelefoneComercial2: p.clienteTelefoneComercial2 ?? "",
      proponente2Nome: p.proponente2?.nome ?? "",
      proponente2Telefone: p.proponente2?.telefone
        ? formatPhone(p.proponente2.telefone)
        : "",
      proponente2Email: p.proponente2?.email ?? "",
      proponente2Cpf: p.proponente2?.cpf ?? "",
      proponente2Rg: p.proponente2?.rg ?? "",
      proponente2EstadoCivil: p.proponente2?.estadoCivil ?? "",
      proponente2Renda:
        p.proponente2?.renda != null ? formatMoneyInput(p.proponente2.renda) : "",
      proponente2TipoRenda: "",
      construtoraId: p.construtoraId ?? "",
      empreendimentoId: p.empreendimentoId ?? "",
      vinculoImovelId:
        p.vinculos?.find((item) => item.imovel?.id)?.imovel?.id ?? "",
      unidade: p.unidade ?? "",
      corretorId: p.corretorId ?? "",
      valor: formatMoneyInput(p.valor),
      sinais: toSinaisForm(p),
      sinaisDatas: toSinaisDatas(p),
      sinaisNomes: toSinaisNomes(p),
      apartado: p.apartado != null ? formatMoneyInput(p.apartado) : "",
      preChaves: toParcelasForm(p.preChaves, p.preChavesDatas),
      posChaves: toParcelasForm(p.posChaves, p.posChavesDatas),
      intercaladas: toParcelasForm(p.intercaladas, p.intercaladasDatas),
      intercaladasTipo: p.intercaladasTipo ?? "",
      fgts: p.fgts != null ? formatMoneyInput(p.fgts) : "",
      moraBem: p.moraBem != null ? formatMoneyInput(p.moraBem) : "",
      mcmv: p.mcmv != null ? formatMoneyInput(p.mcmv) : "",
      parcelaCaixa:
        p.parcelaCaixa != null ? formatMoneyInput(p.parcelaCaixa) : "",
      financiamento:
        p.financiamento != null ? formatMoneyInput(p.financiamento) : "",
      desconto: p.desconto != null ? formatMoneyInput(p.desconto) : "",
      itbi: p.itbi != null ? formatMoneyInput(p.itbi) : "",
      itbiGratis: !!p.itbiGratis,
      registro: p.registro != null ? formatMoneyInput(p.registro) : "",
      registroGratis: !!p.registroGratis,
      tac: p.tac != null ? formatMoneyInput(p.tac) : "",
      tacGratis: !!p.tacGratis,
      escritura: p.escritura != null ? formatMoneyInput(p.escritura) : "",
      escrituraGratis: !!p.escrituraGratis,
      taxaEngenharia:
        p.taxaEngenharia != null ? formatMoneyInput(p.taxaEngenharia) : "",
      taxaEngenhariaGratis: !!p.taxaEngenhariaGratis,
      propostaUsado: !!p.propostaUsado,
      evolucaoParcelas:
        p.evolucaoParcelas != null && p.evolucaoParcelas > 0
          ? String(p.evolucaoParcelas)
          : "",
      evolucaoInicial:
        p.evolucaoInicial != null ? formatMoneyInput(p.evolucaoInicial) : "",
      evolucaoFinal:
        p.evolucaoFinal != null ? formatMoneyInput(p.evolucaoFinal) : "",
      status: p.status,
      validade: toDateInput(p.validade),
      observacao: p.observacao ?? "",
    });
    setSelected(null);
    setOpen(true);
    if (p.leadId) {
      void fetchLeadById(p.leadId)
        .then((api) => {
          const lead = mapApiLead(api);
          setForm((f) =>
            f.leadId === lead.id ? { ...f, ...camposProponente2DoLead(lead) } : f,
          );
        })
        .catch(() => {
          /* mantém o que já veio da proposta */
        });
    }
  }

  function onLeadSelect(leadId: string) {
    const listed =
      visibleLeads.find((l) => l.id === leadId) ??
      leads.find((l) => l.id === leadId);
    const doc = pickDocumentacaoDoLead(documentacoes, leadId);
    if (listed) {
      setForm((f) => patchFormFromLead(f, listed, doc));
    } else {
      setForm((f) => ({
        ...f,
        leadId,
        ...(leadId
          ? {}
          : {
              proponente2Nome: "",
              proponente2Telefone: "",
              proponente2Email: "",
              proponente2Cpf: "",
              proponente2Rg: "",
              proponente2EstadoCivil: "",
              proponente2Renda: "",
              proponente2TipoRenda: "",
            }),
      }));
    }
    void fetchLeadById(leadId)
      .then((api) => {
        const fresh = mapApiLead(api);
        setForm((f) =>
          patchFormFromLead(
            f,
            fresh,
            pickDocumentacaoDoLead(documentacoes, leadId) ?? doc,
          ),
        );
      })
      .catch(() => {
        /* mantém o que já veio da lista */
      });
  }

  const leadAbertaRef = useRef("");
  useEffect(() => {
    if (!leadSearch || leadAbertaRef.current === leadSearch) return;
    leadAbertaRef.current = leadSearch;
    openCreate();
    setForm((atual) => ({ ...atual, status: "negociacao", leadId: leadSearch }));
    onLeadSelect(leadSearch);
  }, [leadSearch]);

  async function buscarCepResidencial(cep = form.clienteCepResidencial) {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8 || cepLoading) return;

    setCepLoading(true);
    try {
      const endereco = await fetchEnderecoPorCep(digits);
      setForm((current) => ({
        ...current,
        clienteCepResidencial: endereco.cep || current.clienteCepResidencial,
        clienteEnderecoResidencial:
          endereco.endereco || current.clienteEnderecoResidencial,
        clienteBairroResidencial:
          endereco.bairro || current.clienteBairroResidencial,
        clienteCidadeResidencial:
          endereco.cidade || current.clienteCidadeResidencial,
        clienteUfResidencial: endereco.uf || current.clienteUfResidencial,
      }));
      toast.success("Endereço preenchido a partir do CEP.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível consultar o CEP.",
      );
    } finally {
      setCepLoading(false);
    }
  }

  async function buscarCepComercial(cep = form.clienteCepComercial) {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8 || cepLoading) return;

    setCepLoading(true);
    try {
      const endereco = await fetchEnderecoPorCep(digits);
      setForm((current) => ({
        ...current,
        clienteCepComercial: endereco.cep || current.clienteCepComercial,
        clienteEnderecoComercial:
          endereco.endereco || current.clienteEnderecoComercial,
        clienteBairroComercial:
          endereco.bairro || current.clienteBairroComercial,
        clienteCidadeComercial:
          endereco.cidade || current.clienteCidadeComercial,
        clienteUfComercial: endereco.uf || current.clienteUfComercial,
      }));
      toast.success("Endereço preenchido a partir do CEP.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível consultar o CEP.",
      );
    } finally {
      setCepLoading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const valor = parseMoney(form.valor);
    if (!form.clienteNome.trim() || valor == null) {
      toast.error("Informe o cliente e o valor de venda.");
      return;
    }

    const payload: CreatePropostaInput = {
      leadId: embed?.seed.leadId || form.leadId || null,
      clienteNome: form.clienteNome.trim(),
      clienteTelefone: form.clienteTelefone
        ? phoneDigits(form.clienteTelefone)
        : null,
      clienteCpf: form.clienteCpf.trim() || null,
      clienteRg: form.clienteRg.trim() || null,
      clienteRgOrgaoEmissor: form.clienteRgOrgaoEmissor.trim() || null,
      clienteDataNascimento: form.clienteDataNascimento || null,
      clienteNacionalidade: form.clienteNacionalidade.trim() || null,
      clienteEstadoCivil: form.clienteEstadoCivil.trim() || null,
      clienteRegimeBens: form.clienteRegimeBens.trim() || null,
      clienteDataCasamento: form.clienteDataCasamento || null,
      clienteNomePai: form.clienteNomePai.trim() || null,
      clienteNomeMae: form.clienteNomeMae.trim() || null,
      clienteRenda: parseMoney(form.clienteRenda),
      clienteTelefoneFixo: form.clienteTelefoneFixo.trim() || null,
      clienteEmail: form.clienteEmail.trim() || null,
      clienteEnderecoResidencial:
        form.clienteEnderecoResidencial.trim() || null,
      clienteBairroResidencial: form.clienteBairroResidencial.trim() || null,
      clienteCidadeResidencial: form.clienteCidadeResidencial.trim() || null,
      clienteUfResidencial: form.clienteUfResidencial.trim() || null,
      clienteCepResidencial: form.clienteCepResidencial.trim() || null,
      clienteCobrancaResidencial: form.clienteCobrancaResidencial,
      clienteEmpregador: form.clienteEmpregador.trim() || null,
      clienteProfissao: form.clienteProfissao.trim() || null,
      clienteEnderecoComercial: form.clienteEnderecoComercial.trim() || null,
      clienteBairroComercial: form.clienteBairroComercial.trim() || null,
      clienteCidadeComercial: form.clienteCidadeComercial.trim() || null,
      clienteUfComercial: form.clienteUfComercial.trim() || null,
      clienteCepComercial: form.clienteCepComercial.trim() || null,
      clienteCobrancaComercial: form.clienteCobrancaComercial,
      clienteSite: form.clienteSite.trim() || null,
      clienteTelefoneComercial1: form.clienteTelefoneComercial1.trim() || null,
      clienteTelefoneComercial2: form.clienteTelefoneComercial2.trim() || null,
      construtoraId: form.construtoraId || null,
      empreendimentoId: form.empreendimentoId || null,
      unidade: form.unidade.trim() || null,
      corretorId: propostaSoMinha ? user?.id ?? null : form.corretorId || null,
      valor,
      entrada: (() => {
        const sinais = sinaisNumeros(form.sinais);
        const total = sinais.reduce((sum, n) => sum + n, 0);
        return total > 0 ? total : null;
      })(),
      sinais: sinaisPreenchidos(form).valores,
      sinaisDatas: sinaisPreenchidos(form).datas,
      sinaisNomes: sinaisPreenchidos(form).nomes,
      apartado: parseMoney(form.apartado),
      preChaves: expandParcelas(form.preChaves),
      posChaves: expandParcelas(form.posChaves),
      intercaladas: expandParcelas(form.intercaladas),
      preChavesDatas: expandDatas(form.preChaves),
      posChavesDatas: expandDatas(form.posChaves),
      intercaladasDatas: expandDatas(form.intercaladas),
      intercaladasTipo: form.intercaladasTipo,
      fgts: parseMoney(form.fgts),
      moraBem: parseMoney(form.moraBem),
      mcmv: parseMoney(form.mcmv),
      parcelaCaixa: parseMoney(form.parcelaCaixa),
      financiamento: parseMoney(form.financiamento),
      desconto: parseMoney(form.desconto),
      itbi: parseMoney(form.itbi),
      itbiGratis: form.itbiGratis,
      registro: parseMoney(form.registro),
      registroGratis: form.registroGratis,
      tac: parseMoney(form.tac),
      evolucaoParcelas: parseQuantidade(form.evolucaoParcelas) || null,
      evolucaoInicial: parseMoney(form.evolucaoInicial),
      evolucaoFinal: parseMoney(form.evolucaoFinal),
      status: form.status,
      validade: form.validade || null,
      observacao: form.observacao.trim() || null,
    };

    setSaving(true);
    try {
      if (formMode === "create") {
        const criada = await createProposta(payload);
        if (form.vinculoImovelId) {
          try {
            await vincularProposta(criada.id, { imovelId: form.vinculoImovelId });
          } catch {
            toast.error("Proposta salva, mas o imóvel não foi vinculado.");
          }
        }
        toast.success("Proposta criada.");
        if (embed) {
          embed.onCreated(criada);
          return;
        }
      } else if (editingId) {
        await updateProposta(editingId, payload);
        if (form.vinculoImovelId) {
          const jaTem = items
            .find((item) => item.id === editingId)
            ?.vinculos?.some((item) => item.imovel?.id === form.vinculoImovelId);
          if (!jaTem) {
            try {
              await vincularProposta(editingId, {
                imovelId: form.vinculoImovelId,
              });
            } catch {
              toast.error("Proposta atualizada, mas o imóvel não foi vinculado.");
            }
          }
        }
        toast.success("Proposta atualizada.");
      }
      setOpen(false);
      await load();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Não foi possível salvar.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function patchStatus(id: string, next: PropostaStatus) {
    setActionLoading(true);
    try {
      const updated = await updateProposta(id, { status: next });
      setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
      setSelected((atual) => (atual?.id === id ? updated : atual));
      toast.success(`Status: ${PROPOSTA_STATUS_LABEL[next]}`);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Falha ao atualizar status.";
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  }

  async function patchStatusUsado(
    vendaId: string,
    propostaId: string,
    next: PropostaUsadoStatus,
  ) {
    setActionLoading(true);
    try {
      const updated = await updatePropostaUsado(vendaId, propostaId, {
        status: next,
      });
      setUsadosPropostas((prev) =>
        prev.map((item) =>
          item.id === propostaId ? { ...item, ...updated } : item,
        ),
      );
      toast.success(`Status: ${USADO_PROPOSTA_STATUS_LABEL[next]}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Falha ao atualizar status.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    try {
      await deleteProposta(deleteId);
      toast.success("Proposta excluída.");
      setDeleteId(null);
      setSelected(null);
      await load();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Falha ao excluir.";
      toast.error(msg);
    }
  }

  return (
    <div className={embed ? "hidden" : undefined}>
      <PageHeader
        eyebrow="Propostas"
        title="Propostas"
        description="Lançamentos e vendas de usados no mesmo pipeline"
        actions={
          canCreateProposta ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-1" />
                Nova proposta
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={openCreate}>
                Lançamento
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void openUsadoCreate()}>
                Usado
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          ) : null
        }
      />

      <PagePanel
        inset="muted"
        className="mb-4"
        title="Pipeline de propostas"
        description="Volume e aceite no recorte atual."
      >
      <section className="grid gap-3 grid-cols-2 xl:grid-cols-4">
        <FinanceKpiCard
          variant="dash"
          label="Propostas (filtro)"
          value={kpis.total}
          icon={FileText}
          tone="blue"
          format="number"
        />
        <FinanceKpiCard
          variant="dash"
          label="VGV das propostas"
          value={kpis.valor}
          icon={Handshake}
          tone="violet"
        />
        <FinanceKpiCard
          variant="dash"
          label="Aceitas"
          value={kpis.aceitas}
          icon={CheckCircle2}
          tone="emerald"
          format="number"
          suffix={kpis.valorAceitas ? `· ${brl(kpis.valorAceitas)}` : undefined}
        />
        <FinanceKpiCard
          variant="dash"
          label="Em aberto"
          value={kpis.emAberto}
          icon={Clock3}
          tone="orange"
          format="number"
          suffix={`· ${kpis.taxaAceite.toFixed(0)}% aceite`}
        />
      </section>
      </PagePanel>

      <div className={FILTER_BAR_SHELL}>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Ordenar
          </span>
          <TableSortSelect
            value={sort}
            onChange={setSort}
            className={cn("w-56", FILTER_CONTROL)}
          />
        </div>
        <div className="relative min-w-0 flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar código, cliente, empreendimento…"
            className={cn("pl-9", FILTER_CONTROL)}
          />
        </div>
        <FiltrosPainel
          kicker="Propostas"
          description="Origem, período, status, corretor e equipe."
          confirmLabel="Ver propostas"
          resultCount={linhas.length}
          activeCount={
            [
              origem !== "todos",
              periodo !== "tudo",
              status !== "todos",
              isManager && !propostaSoMinha && corretorId !== "todos",
              isManager && !isGerente && equipeId !== "todos",
            ].filter(Boolean).length
          }
          onClear={() => {
            setOrigem("todos");
            setPeriodo("tudo");
            setStatus("todos");
            setCorretorId("todos");
            setEquipeId("todos");
          }}
        >
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Building2 className="size-3.5 text-[#079ED4]" />
              Origem
            </Label>
            <Select
              value={origem}
              onValueChange={(v) => setOrigem(v as OrigemProposta)}
            >
              <SelectTrigger className={FILTRO_CAMPO}>
                <SelectValue placeholder="Origem" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Lançamentos e usados</SelectItem>
                <SelectItem value="lancamento">Lançamentos</SelectItem>
                <SelectItem value="usado">Usados</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-[#079ED4]" />
              Período
            </Label>
            <Select
              value={periodo}
              onValueChange={(v) => setPeriodo(v as PeriodoFiltro)}
            >
              <SelectTrigger className={FILTRO_CAMPO}>
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                {PERIODO_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-[#079ED4]" />
              Status
            </Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as PropostaStatus | "todos")}
            >
              <SelectTrigger className={FILTRO_CAMPO}>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isManager && !propostaSoMinha ? (
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <UserRound className="size-3.5 text-[#079ED4]" />
                Corretor
              </Label>
              <Select value={corretorId} onValueChange={setCorretorId}>
                <SelectTrigger className={FILTRO_CAMPO}>
                  <SelectValue placeholder="Corretor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os corretores</SelectItem>
                  {corretorOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {isManager && !isGerente ? (
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <Users className="size-3.5 text-[#079ED4]" />
                Equipe
              </Label>
              <Select value={equipeId} onValueChange={setEquipeId}>
                <SelectTrigger className={FILTRO_CAMPO}>
                  <SelectValue placeholder="Equipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas as equipes</SelectItem>
                  {equipes.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </FiltrosPainel>
      </div>

      <Card className="overflow-hidden rounded-2xl">
        <Table className="[&_th]:px-4 [&_td]:px-4 [&_th]:text-[11px] [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted-foreground">
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Empreendimento</TableHead>
              <TableHead>Vínculos</TableHead>
              <TableHead>Corretor</TableHead>
              <TableHead>Criado por</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Validade</TableHead>
              <TableHead className="w-12 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {showPropostaSkeleton ? (
              <SkeletonTableRows rows={8} cols={9} />
            ) : sortedRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  Nenhuma proposta para os filtros selecionados.
                </TableCell>
              </TableRow>
            ) : (
              pager.pageItems.map((linha) => {
                if (linha.kind === "usado") {
                  const p = linha.proposta;
                  const imovel = p.vendaUsado?.imovel;
                  const titulo = imovel?.titulo || "Sem imóvel";
                  const endereco = [
                    imovel?.logradouro,
                    imovel?.numero,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  const complemento = [imovel?.bairro, imovel?.cidade]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <TableRow
                      key={linha.id}
                      className="cursor-pointer hover:bg-muted/40"
                      onClick={() => void abrirPropostaUsado(p)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback
                              className={cn(
                                "text-xs text-white",
                                lostLeadAvatarClass(p.interessado.nome),
                              )}
                            >
                              {initialsNome(p.interessado.nome)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium">
                              {p.interessado.nome}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {p.interessado.telefone
                                ? formatPhone(p.interessado.telefone)
                                : "—"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{titulo}</div>
                        <div className="text-xs text-muted-foreground">
                          {endereco || "Sem unidade"}
                          {complemento ? ` · ${complemento}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[140px] align-top">
                        {endereco || complemento ? (
                          <div className="space-y-0.5">
                            {endereco ? (
                              <div className="truncate text-xs text-foreground" title={endereco}>
                                {endereco}
                              </div>
                            ) : null}
                            {complemento ? (
                              <div className="truncate text-xs text-foreground" title={complemento}>
                                {complemento}
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm uppercase tracking-wide text-muted-foreground">
                        <div>{p.responsavel.name}</div>
                        <div className="text-xs normal-case tracking-normal">
                          {p.responsavel.equipe?.name ?? "Sem equipe"}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {p.responsavel.name}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {brl(p.valorAtual ?? p.valor)}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={p.status}
                          disabled={actionLoading || !p.vendaUsado?.id}
                          onValueChange={(value) => {
                            const vendaId = p.vendaUsado?.id;
                            if (!vendaId) return;
                            void patchStatusUsado(
                              vendaId,
                              p.id,
                              value as PropostaUsadoStatus,
                            );
                          }}
                        >
                          <SelectTrigger className={cn("h-8 w-[9.5rem]", classeStatusUsado(p.status))}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(
                              Object.keys(USADO_PROPOSTA_STATUS_LABEL) as PropostaUsadoStatus[]
                            ).map((status) => (
                              <SelectItem key={status} value={status}>
                                {USADO_PROPOSTA_STATUS_LABEL[status]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        —
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              aria-label="Ações"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => void abrirPropostaUsado(p)}>
                              <Eye className="h-4 w-4" />
                              Visualizar
                            </DropdownMenuItem>
                            {p.vendaUsado?.id ? (
                              <DropdownMenuItem asChild>
                                <Link
                                  to="/imoveis-usados/vendas/$id"
                                  params={{ id: p.vendaUsado.id }}
                                >
                                  <Home className="h-4 w-4" />
                                  Abrir venda
                                </Link>
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                }
                const p = linha.proposta;
                return (
                <TableRow
                  key={p.id}
                  className="cursor-pointer hover:bg-muted/40"
                  onClick={() => setSelected(p)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback
                          className={cn(
                            "text-xs text-white",
                            lostLeadAvatarClass(p.clienteNome),
                          )}
                        >
                          {initialsNome(p.clienteNome)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium">{p.clienteNome}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.clienteTelefone
                            ? formatPhone(p.clienteTelefone)
                            : "—"}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">
                      {p.empreendimento?.nome ?? "—"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.unidade ? `Un. ${p.unidade}` : "Sem unidade"}
                      {p.construtora ? ` · ${p.construtora.nome}` : ""}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[140px] align-top">
                    {(p.vinculos ?? []).length === 0 ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <div className="space-y-0.5">
                        {(p.vinculos ?? []).slice(0, 6).map((vinculo) => (
                          <div
                            key={vinculo.id}
                            className="truncate text-xs text-foreground"
                            title={rotuloPropostaVinculoCurto(vinculo)}
                          >
                            {rotuloPropostaVinculoCurto(vinculo)}
                          </div>
                        ))}
                        {(p.vinculos ?? []).length > 6 ? (
                          <div className="text-[11px] font-medium text-muted-foreground">
                            +{(p.vinculos ?? []).length - 6}{" "}
                            {(p.vinculos ?? []).length - 6 === 1
                              ? "imóvel"
                              : "imóveis"}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm uppercase tracking-wide text-muted-foreground">
                    <div>{p.corretor?.name ?? "—"}</div>
                    <div className="text-xs normal-case tracking-normal">
                      {equipeName(p)}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {p.autor?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {brl(p.valor)}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={p.status}
                      disabled={actionLoading}
                      onValueChange={(value) =>
                        void patchStatus(p.id, value as PropostaStatus)
                      }
                    >
                      <SelectTrigger className={cn("h-8 w-[9.5rem]", propostaStatusClass(p.status))}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          Object.keys(PROPOSTA_STATUS_LABEL) as PropostaStatus[]
                        ).map((status) => (
                          <SelectItem key={status} value={status}>
                            {PROPOSTA_STATUS_LABEL[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatPropostaDate(p.validade)}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <PropostaActionMenus
                      proposta={p}
                      brand={pdfBrand}
                      compact
                      onView={() => setSelected(p)}
                      onEdit={canEditProposta ? () => openEdit(p) : undefined}
                      onDelete={
                        canDeleteProposta ? () => setDeleteId(p.id) : undefined
                      }
                      onVincular={() => setVinculoTarget(p)}
                      onRequestWhatsAppPhone={(item) => {
                        setWhatsAppTarget(item);
                        setWhatsAppPhone(
                          item.clienteTelefone
                            ? formatPhone(item.clienteTelefone)
                            : "",
                        );
                      }}
                      onOpenQr={(item) => {
                        if (!propostaWhatsAppDigits(item.clienteTelefone)) {
                          toast.error(
                            "Informe um telefone válido para gerar o QR Code.",
                          );
                          return;
                        }
                        setQrTarget(item);
                      }}
                    />
                  </TableCell>
                </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <TablePager
          page={pager.page}
          totalPages={pager.totalPages}
          total={pager.total}
          onPageChange={pager.setPage}
        />
      </Card>
      <p className="text-xs text-muted-foreground mt-2">
        {linhas.length} de {items.length + usadosPropostas.length} propostas
      </p>

      <FormDialogShell
        open={Boolean(selected)}
        onOpenChange={(openDialog) => {
          if (openDialog) return;
          setSelected(null);
          if (abrirId) {
            void navigate({ to: "/propostas", search: {}, replace: true });
          }
        }}
        icon={<FileText className="size-5" />}
        title={selected?.codigo ?? "Proposta"}
        description={
          selected ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={propostaStatusClass(selected.status)}
                title={PROPOSTA_STATUS_LABEL[selected.status]}
              >
                {PROPOSTA_STATUS_LABEL[selected.status]}
              </Badge>
              <span>A negociação. A jornada do comprador abre em Vendas se esta for a aceita.</span>
              <span>Criada por {selected.autor?.name ?? "—"}</span>
            </span>
          ) : undefined
        }
        className="max-w-6xl"
        footer={
          selected ? (
            <FormDialogActions>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelected(null)}
              >
                Fechar
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteId(selected.id)}
              >
                <Trash2 className="mr-1 size-4" />
                Excluir
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => openEdit(selected)}
              >
                <Pencil className="mr-1 size-4" />
                Editar
              </Button>
              {selected.status === "rascunho" && (
                <Button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void patchStatus(selected.id, "enviada")}
                >
                  <Send className="mr-1 size-4" />
                  Enviar
                </Button>
              )}
              {(selected.status === "enviada" ||
                selected.status === "negociacao") && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionLoading}
                    onClick={() => void patchStatus(selected.id, "recusada")}
                  >
                    <XCircle className="mr-1 size-4" />
                    Recusar
                  </Button>
                  {!selected.origemPublica && (
                    <Button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => void patchStatus(selected.id, "aceita")}
                    >
                      <CheckCircle2 className="mr-1 size-4" />
                      Aceitar
                    </Button>
                  )}
                </>
              )}
            </FormDialogActions>
          ) : undefined
        }
      >
        {selected && (
          <FormDialogBody>
            <FormSection title="Cliente e imóvel">
              <div className="grid gap-4 sm:grid-cols-2">
                <DetailField label="Cliente" value={selected.clienteNome} />
                <DetailField
                  label="Telefone"
                  value={
                    selected.clienteTelefone
                      ? formatPhone(selected.clienteTelefone)
                      : "—"
                  }
                />
                <DetailField
                  label="Empreendimento"
                  value={selected.empreendimento?.nome ?? "—"}
                />
                <DetailField
                  label="Unidade"
                  value={selected.unidade ? `Un. ${selected.unidade}` : "—"}
                />
                <DetailField
                  label="Construtora"
                  value={selected.construtora?.nome ?? "—"}
                />
                <DetailField
                  label="Corretor"
                  value={selected.corretor?.name ?? "—"}
                />
                <DetailField
                  label="Equipe"
                  value={equipeName(selected)}
                />
                <DetailField
                  label="Status"
                  value={PROPOSTA_STATUS_LABEL[selected.status]}
                />
              </div>
            </FormSection>

            <FormSection title="Valores">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border/60 bg-muted/25 px-4 py-3">
                  <div className="text-xs text-muted-foreground">
                    Valor de venda
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                    {brl(selected.valor)}
                  </div>
                </div>
                {selected.desconto != null && selected.desconto > 0 ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                    <div className="text-xs font-medium text-amber-800 dark:text-amber-300">
                      Desconto do empreendimento
                    </div>
                    <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-amber-900 dark:text-amber-200">
                      {brl(selected.desconto)}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Valor com desconto:{" "}
                      <span className="font-medium tabular-nums text-foreground">
                        {brl(Math.max(0, selected.valor - selected.desconto))}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Composição do pagamento
                </div>
                <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                  {getPropostaValoresOrdem().map((key) => {
                    if (key === "parcelaCaixa") {
                      if (selected.parcelaCaixa == null) return null;
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-3 bg-muted/30 px-3 py-2.5"
                        >
                          <span className="text-sm text-muted-foreground">
                            {labelValorProposta(key)}
                          </span>
                          <span className="text-sm font-medium tabular-nums">
                            {brl(selected.parcelaCaixa)}
                          </span>
                        </div>
                      );
                    }
                    if (
                      key === "preChaves" ||
                      key === "posChaves" ||
                      key === "intercaladas"
                    ) {
                      const values = selected[key] ?? [];
                      if (!values.length) return null;
                      const resumo = parcelasResumo(values);
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-3 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="text-sm text-muted-foreground">
                              {labelValorProposta(key, selected.intercaladasTipo)}
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                              {resumo.equal
                                ? `${resumo.quantidade} × ${brl(resumo.valorUnitario)}`
                                : `${resumo.quantidade} parcelas (valores variados)`}
                            </div>
                          </div>
                          <span className="text-sm font-medium tabular-nums shrink-0">
                            {brl(resumo.subtotal)}
                          </span>
                        </div>
                      );
                    }
                    const value = selected[key];
                    if (value == null) return null;
                    const detalhe =
                      key === "entrada" && (selected.sinais?.length ?? 0) > 1
                        ? selected.sinais!.map((n) => brl(n)).join(" · ")
                        : null;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm text-muted-foreground">
                            {labelValorProposta(key)}
                          </div>
                          {detalhe ? (
                            <div className="text-xs text-muted-foreground tabular-nums">
                              {detalhe}
                            </div>
                          ) : null}
                        </div>
                        <span className="text-sm font-medium tabular-nums shrink-0">
                          {brl(value)}
                        </span>
                      </div>
                    );
                  })}
                  {!PROPOSTA_SIMPLES_KEYS.some(
                    (key) =>
                      !PROPOSTA_INFORMATIVA_KEYS.includes(
                        key as (typeof PROPOSTA_INFORMATIVA_KEYS)[number],
                      ) && selected[key] != null,
                  ) &&
                  !PROPOSTA_LISTA_KEYS.some(
                    (key) => (selected[key] ?? []).length > 0,
                  ) ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">
                      Nenhuma composição informada.
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border/60 px-3 py-2.5">
                  <div className="text-xs text-muted-foreground">
                    Total da composição
                  </div>
                  <div className="mt-1 text-sm font-semibold tabular-nums">
                    {brl(propostaComposicaoTotal(selected))}
                  </div>
                </div>
                <div className="rounded-lg border border-border/60 px-3 py-2.5">
                  <div className="text-xs text-muted-foreground">Diferença</div>
                  <div
                    className={cn(
                      "mt-1 text-sm font-semibold tabular-nums",
                      propostaDiferenca(selected) === 0
                        ? "text-emerald-700 dark:text-emerald-300"
                        : propostaDiferenca(selected) < 0
                          ? "text-destructive"
                          : "text-amber-800 dark:text-amber-300",
                    )}
                  >
                    {brl(propostaDiferenca(selected))}
                  </div>
                </div>
              </div>
            </FormSection>

            <FormSection title="Datas">
              <div className="grid gap-4 sm:grid-cols-3">
                <DetailField
                  label="Criada em"
                  value={formatPropostaDate(selected.createdAt)}
                />
                <DetailField
                  label="Enviada em"
                  value={
                    selected.enviadaEm
                      ? formatPropostaDate(selected.enviadaEm)
                      : "Ainda não enviada"
                  }
                />
                <DetailField
                  label="Validade"
                  value={formatPropostaDate(selected.validade)}
                />
              </div>
            </FormSection>

            {selected.observacao ? (
              <FormSection title="Observação">
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {selected.observacao}
                </p>
              </FormSection>
            ) : null}

            <FormSection title="Histórico">
              {historico.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum evento registrado.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {historico.map((evento) => (
                    <li
                      key={evento.id}
                      className="rounded-lg border bg-muted/20 px-3 py-2"
                    >
                      <p className="font-medium">
                        {evento.tipo.replaceAll("_", " ")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {evento.atorNome ? `${evento.atorNome} · ` : ""}
                        {new Date(evento.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </FormSection>
          </FormDialogBody>
        )}
      </FormDialogShell>

      <Dialog
        open={Boolean(whatsAppTarget)}
        onOpenChange={(openDialog) => {
          if (!openDialog) {
            setWhatsAppTarget(null);
            setWhatsAppPhone("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Compartilhar no WhatsApp</DialogTitle>
            <DialogDescription>
              Informe o telefone do cliente com DDD. O compartilhamento tentará
              anexar o PDF e já incluirá a mensagem pronta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="whatsapp-phone">Telefone</Label>
            <Input
              id="whatsapp-phone"
              placeholder={PHONE_PLACEHOLDER}
              value={whatsAppPhone}
              onChange={(e) => setWhatsAppPhone(formatPhone(e.target.value))}
            />
            {whatsAppPhone && !isValidPhone(whatsAppPhone) ? (
              <p className="text-xs text-destructive">
                {PHONE_INVALID_MESSAGE}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setWhatsAppTarget(null);
                setWhatsAppPhone("");
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={!whatsAppTarget || !isValidPhone(whatsAppPhone)}
              onClick={() => {
                if (!whatsAppTarget || !isValidPhone(whatsAppPhone)) return;
                void sharePropostaPdfWhatsApp(
                  whatsAppTarget,
                  pdfBrand,
                  phoneDigits(whatsAppPhone),
                )
                  .then((mode) => {
                    if (mode === "fallback") shareToast();
                    setWhatsAppTarget(null);
                    setWhatsAppPhone("");
                  })
                  .catch(() =>
                    toast.error("Não foi possível compartilhar o PDF."),
                  );
              }}
            >
              Enviar proposta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(qrTarget)}
        onOpenChange={(openDialog) => !openDialog && setQrTarget(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code do WhatsApp</DialogTitle>
            <DialogDescription>
              Escaneie para abrir uma conversa com a mensagem da proposta
              pronta.
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-72 items-center justify-center rounded-lg border bg-white p-4">
            {qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt="QR Code para compartilhar proposta pelo WhatsApp"
                className="h-64 w-64"
              />
            ) : (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(vinculoTarget)}
        onOpenChange={(openDialog) => !openDialog && setVinculoTarget(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Vincular imóvel ou empreendimento</DialogTitle>
            <DialogDescription>
              {vinculoTarget
                ? `Proposta ${vinculoTarget.codigo} · ${vinculoTarget.clienteNome}`
                : null}
            </DialogDescription>
          </DialogHeader>
          {vinculoTarget ? (
            <PropostaVinculosPanel
              propostaId={vinculoTarget.id}
              empreendimentos={empreendimentos}
              onChanged={() => {
                void fetchPropostas().then((propostas) => {
                  setItems(propostas);
                  setSelected(
                    (atual) =>
                      propostas.find((item) => item.id === atual?.id) ?? atual,
                  );
                  setVinculoTarget(
                    (atual) =>
                      propostas.find((item) => item.id === atual?.id) ?? atual,
                  );
                });
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <FormDialogShell
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) embed?.onClose();
        }}
        className="max-w-7xl"
        contentClassName="flex min-h-0 flex-col !overflow-hidden"
        icon={<FileText className="w-5 h-5" />}
        title={formMode === "create" ? "Nova proposta" : "Editar proposta"}
        description="Preencha os dados comerciais da proposta."
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void downloadPropostaPdfCliente(draftProposta, pdfBrand)
              }
              disabled={saving}
            >
              <Download className="mr-1 h-4 w-4" />
              Baixar prévia
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="proposta-form"
              loading={saving}
              loadingText="Salvando..."
            >
              Salvar
            </Button>
          </FormDialogActions>
        }
      >
        <FormDialogBody className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:h-full lg:grid-cols-[minmax(28rem,1fr)_minmax(28rem,1.25fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:space-y-0">
          <form
            id="proposta-form"
            className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] lg:h-full"
            onSubmit={onSubmit}
          >
            <div className="flex flex-wrap gap-1.5 rounded-xl border bg-muted/30 p-2">
              {(
                [
                  ["usuario", "Usuário"],
                  ["endereco", "Endereço e trabalho"],
                  ["imovel", "Imóvel"],
                  ["valores", "Valores"],
                  ["despesas", "Despesas"],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={formSection === id ? "default" : "ghost"}
                  className="h-auto min-h-9 min-w-[6.75rem] flex-1 basis-[calc(50%-0.375rem)] justify-center whitespace-normal px-2.5 py-1.5 text-center leading-tight sm:basis-[calc(33.333%-0.375rem)]"
                  onClick={() => setFormSection(id)}
                >
                  {label}
                </Button>
              ))}
            </div>

            {formSection === "usuario" ? (
              <>
                <FormSection title="Cliente">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Lead / cliente (opcional)</Label>
                      <Popover
                        modal
                        open={leadPickerOpen}
                        onOpenChange={setLeadPickerOpen}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={leadPickerOpen}
                            className="h-10 w-full justify-between font-normal"
                          >
                            <span className="truncate">
                              {selectedLead
                                ? leadPickerLabel(selectedLead)
                                : "Buscar por nome ou telefone..."}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-(--radix-popover-trigger-width) p-0"
                          align="start"
                          onWheel={(e) => e.stopPropagation()}
                        >
                          <Command>
                            <CommandInput placeholder="Nome ou telefone..." />
                            <CommandList>
                              <CommandEmpty>
                                Nenhum lead encontrado.
                              </CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="sem vinculo"
                                  onSelect={() => {
                                    onLeadSelect("");
                                    setLeadPickerOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      !form.leadId
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  Sem vínculo
                                </CommandItem>
                                {visibleLeads.map((l) => {
                                  const label = leadPickerLabel(l);
                                  const searchValue = [
                                    l.nome,
                                    l.telefone,
                                    phoneDigits(l.telefone),
                                    l.tipo,
                                  ]
                                    .filter(Boolean)
                                    .join(" ");
                                  return (
                                    <CommandItem
                                      key={l.id}
                                      value={searchValue}
                                      onSelect={() => {
                                        onLeadSelect(l.id);
                                        setLeadPickerOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          form.leadId === l.id
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                      <span className="truncate">{label}</span>
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <p className="text-[11px] text-muted-foreground">
                        Lista todos os leads e clientes.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="clienteNome">Nome *</Label>
                      <Input
                        id="clienteNome"
                        value={form.clienteNome}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            clienteNome: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="clienteTelefone">Telefone</Label>
                      <Input
                        id="clienteTelefone"
                        value={form.clienteTelefone}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            clienteTelefone: formatPhone(e.target.value),
                          }))
                        }
                        placeholder={PHONE_PLACEHOLDER}
                      />
                    </div>
                  </div>
                </FormSection>

                <FormSection title="Dados pessoais (opcional)">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <OptionalField
                      label="CPF"
                      value={form.clienteCpf}
                      onChange={(clienteCpf) =>
                        setForm((f) => ({
                          ...f,
                          clienteCpf: formatCpfCnpj(digitsOnly(clienteCpf, 11)),
                        }))
                      }
                      placeholder="000.000.000-00"
                    />
                    <OptionalField
                      label="Identidade (RG)"
                      value={form.clienteRg}
                      onChange={(clienteRg) =>
                        setForm((f) => ({ ...f, clienteRg }))
                      }
                    />
                    <OptionalField
                      label="Órgão emissor"
                      value={form.clienteRgOrgaoEmissor}
                      onChange={(clienteRgOrgaoEmissor) =>
                        setForm((f) => ({ ...f, clienteRgOrgaoEmissor }))
                      }
                    />
                    <OptionalField
                      label="Nascimento"
                      type="date"
                      value={form.clienteDataNascimento}
                      onChange={(clienteDataNascimento) =>
                        setForm((f) => ({ ...f, clienteDataNascimento }))
                      }
                    />
                    <OptionalField
                      label="Nacionalidade"
                      value={form.clienteNacionalidade}
                      onChange={(clienteNacionalidade) =>
                        setForm((f) => ({ ...f, clienteNacionalidade }))
                      }
                    />
                    <OptionalField
                      label="Estado civil"
                      value={form.clienteEstadoCivil}
                      onChange={(clienteEstadoCivil) =>
                        setForm((f) => ({ ...f, clienteEstadoCivil }))
                      }
                    />
                    <OptionalField
                      label="Regime de bens"
                      value={form.clienteRegimeBens}
                      onChange={(clienteRegimeBens) =>
                        setForm((f) => ({ ...f, clienteRegimeBens }))
                      }
                    />
                    <OptionalField
                      label="Data do casamento"
                      type="date"
                      value={form.clienteDataCasamento}
                      onChange={(clienteDataCasamento) =>
                        setForm((f) => ({ ...f, clienteDataCasamento }))
                      }
                    />
                    <OptionalField
                      label="Renda mensal"
                      value={form.clienteRenda}
                      onChange={(clienteRenda) =>
                        setForm((f) => ({
                          ...f,
                          clienteRenda: maskMoneyInput(clienteRenda),
                        }))
                      }
                      placeholder="0,00"
                    />
                    <OptionalField
                      label="Filiação — pai"
                      value={form.clienteNomePai}
                      onChange={(clienteNomePai) =>
                        setForm((f) => ({ ...f, clienteNomePai }))
                      }
                    />
                    <OptionalField
                      label="Filiação — mãe"
                      value={form.clienteNomeMae}
                      onChange={(clienteNomeMae) =>
                        setForm((f) => ({ ...f, clienteNomeMae }))
                      }
                    />
                    <OptionalField
                      label="Telefone fixo"
                      value={form.clienteTelefoneFixo}
                      onChange={(clienteTelefoneFixo) =>
                        setForm((f) => ({
                          ...f,
                          clienteTelefoneFixo: formatPhone(clienteTelefoneFixo),
                        }))
                      }
                    />
                    <OptionalField
                      label="E-mail"
                      type="email"
                      value={form.clienteEmail}
                      onChange={(clienteEmail) =>
                        setForm((f) => ({ ...f, clienteEmail }))
                      }
                    />
                  </div>
                </FormSection>
                {form.proponente2Nome ||
                form.proponente2Cpf ||
                selectedLead?.temConjuge ? (
                  <FormSection title="Proponente 2">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <OptionalField
                        label="Nome"
                        value={form.proponente2Nome}
                        onChange={(proponente2Nome) =>
                          setForm((f) => ({ ...f, proponente2Nome }))
                        }
                      />
                      <OptionalField
                        label="Telefone"
                        value={form.proponente2Telefone}
                        onChange={(proponente2Telefone) =>
                          setForm((f) => ({
                            ...f,
                            proponente2Telefone: formatPhone(proponente2Telefone),
                          }))
                        }
                      />
                      <OptionalField
                        label="E-mail"
                        type="email"
                        value={form.proponente2Email}
                        onChange={(proponente2Email) =>
                          setForm((f) => ({ ...f, proponente2Email }))
                        }
                      />
                      <OptionalField
                        label="CPF"
                        value={form.proponente2Cpf}
                        onChange={(proponente2Cpf) =>
                          setForm((f) => ({
                            ...f,
                            proponente2Cpf: formatCpfCnpj(proponente2Cpf),
                          }))
                        }
                      />
                      <OptionalField
                        label="RG"
                        value={form.proponente2Rg}
                        onChange={(proponente2Rg) =>
                          setForm((f) => ({
                            ...f,
                            proponente2Rg: formatRg(proponente2Rg),
                          }))
                        }
                      />
                      <OptionalField
                        label="Estado civil"
                        value={form.proponente2EstadoCivil}
                        onChange={(proponente2EstadoCivil) =>
                          setForm((f) => ({ ...f, proponente2EstadoCivil }))
                        }
                      />
                      <OptionalField
                        label="Tipo de renda"
                        value={form.proponente2TipoRenda}
                        onChange={(proponente2TipoRenda) =>
                          setForm((f) => ({ ...f, proponente2TipoRenda }))
                        }
                      />
                      <OptionalField
                        label="Renda"
                        value={form.proponente2Renda}
                        onChange={(proponente2Renda) =>
                          setForm((f) => ({
                            ...f,
                            proponente2Renda: maskMoneyInput(proponente2Renda),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                  </FormSection>
                ) : null}
              </>
            ) : null}

            {formSection === "endereco" ? (
              <>
              <FormSection title="Endereço residencial (opcional)">
                <div className="grid gap-3 sm:grid-cols-2">
                  <OptionalField
                    label="Endereço residencial"
                    value={form.clienteEnderecoResidencial}
                    onChange={(clienteEnderecoResidencial) =>
                      setForm((f) => ({ ...f, clienteEnderecoResidencial }))
                    }
                  />
                  <OptionalField
                    label="Bairro"
                    value={form.clienteBairroResidencial}
                    onChange={(clienteBairroResidencial) =>
                      setForm((f) => ({ ...f, clienteBairroResidencial }))
                    }
                  />
                  <OptionalField
                    label="Cidade"
                    value={form.clienteCidadeResidencial}
                    onChange={(clienteCidadeResidencial) =>
                      setForm((f) => ({ ...f, clienteCidadeResidencial }))
                    }
                  />
                  <OptionalField
                    label="UF"
                    value={form.clienteUfResidencial}
                    onChange={(clienteUfResidencial) =>
                      setForm((f) => ({
                        ...f,
                        clienteUfResidencial: clienteUfResidencial
                          .toUpperCase()
                          .slice(0, 2),
                      }))
                    }
                  />
                  <OptionalField
                    label={cepLoading ? "CEP — consultando..." : "CEP"}
                    value={form.clienteCepResidencial}
                    onChange={(clienteCepResidencial) => {
                      const cep = digitsOnly(clienteCepResidencial, 8).replace(
                        /^(\d{5})(\d)/,
                        "$1-$2",
                      );
                      setForm((f) => ({ ...f, clienteCepResidencial: cep }));
                      if (cep.replace(/\D/g, "").length === 8) {
                        void buscarCepResidencial(cep);
                      }
                    }}
                    placeholder="00000-000"
                  />
                  <div className="space-y-1.5">
                    <Label>Cobrança neste endereço?</Label>
                    <Select
                      value={
                        form.clienteCobrancaResidencial === null
                          ? "__none__"
                          : form.clienteCobrancaResidencial
                            ? "sim"
                            : "nao"
                      }
                      onValueChange={(value) =>
                        setForm((f) => ({
                          ...f,
                          clienteCobrancaResidencial:
                            value === "__none__" ? null : value === "sim",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Não informado</SelectItem>
                        <SelectItem value="sim">Sim</SelectItem>
                        <SelectItem value="nao">Não</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </FormSection>
              <FormSection title="Dados profissionais (opcional)">
                <div className="grid gap-3 sm:grid-cols-2">
                  <OptionalField
                    label="Empresa onde trabalha"
                    value={form.clienteEmpregador}
                    onChange={(clienteEmpregador) =>
                      setForm((f) => ({ ...f, clienteEmpregador }))
                    }
                  />
                  <OptionalField
                    label="Profissão"
                    value={form.clienteProfissao}
                    onChange={(clienteProfissao) =>
                      setForm((f) => ({ ...f, clienteProfissao }))
                    }
                  />
                  <OptionalField
                    label="Endereço comercial"
                    value={form.clienteEnderecoComercial}
                    onChange={(clienteEnderecoComercial) =>
                      setForm((f) => ({ ...f, clienteEnderecoComercial }))
                    }
                  />
                  <OptionalField
                    label="Bairro comercial"
                    value={form.clienteBairroComercial}
                    onChange={(clienteBairroComercial) =>
                      setForm((f) => ({ ...f, clienteBairroComercial }))
                    }
                  />
                  <OptionalField
                    label="Cidade comercial"
                    value={form.clienteCidadeComercial}
                    onChange={(clienteCidadeComercial) =>
                      setForm((f) => ({ ...f, clienteCidadeComercial }))
                    }
                  />
                  <OptionalField
                    label="UF comercial"
                    value={form.clienteUfComercial}
                    onChange={(clienteUfComercial) =>
                      setForm((f) => ({
                        ...f,
                        clienteUfComercial: clienteUfComercial
                          .toUpperCase()
                          .slice(0, 2),
                      }))
                    }
                  />
                  <OptionalField
                    label={cepLoading ? "CEP comercial — consultando..." : "CEP comercial"}
                    value={form.clienteCepComercial}
                    onChange={(clienteCepComercial) => {
                      const cep = digitsOnly(clienteCepComercial, 8).replace(
                        /^(\d{5})(\d)/,
                        "$1-$2",
                      );
                      setForm((f) => ({ ...f, clienteCepComercial: cep }));
                      if (cep.replace(/\D/g, "").length === 8) {
                        void buscarCepComercial(cep);
                      }
                    }}
                    placeholder="00000-000"
                  />
                  <OptionalField
                    label="Site"
                    value={form.clienteSite}
                    onChange={(clienteSite) =>
                      setForm((f) => ({ ...f, clienteSite }))
                    }
                  />
                  <OptionalField
                    label="Telefone comercial 1"
                    value={form.clienteTelefoneComercial1}
                    onChange={(clienteTelefoneComercial1) =>
                      setForm((f) => ({
                        ...f,
                        clienteTelefoneComercial1: formatPhone(
                          clienteTelefoneComercial1,
                        ),
                      }))
                    }
                  />
                  <OptionalField
                    label="Telefone comercial 2"
                    value={form.clienteTelefoneComercial2}
                    onChange={(clienteTelefoneComercial2) =>
                      setForm((f) => ({
                        ...f,
                        clienteTelefoneComercial2: formatPhone(
                          clienteTelefoneComercial2,
                        ),
                      }))
                    }
                  />
                  <div className="space-y-1.5">
                    <Label>Cobrança neste endereço?</Label>
                    <Select
                      value={
                        form.clienteCobrancaComercial === null
                          ? "__none__"
                          : form.clienteCobrancaComercial
                            ? "sim"
                            : "nao"
                      }
                      onValueChange={(value) =>
                        setForm((f) => ({
                          ...f,
                          clienteCobrancaComercial:
                            value === "__none__" ? null : value === "sim",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Não informado</SelectItem>
                        <SelectItem value="sim">Sim</SelectItem>
                        <SelectItem value="nao">Não</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </FormSection>
              </>
            ) : null}

            {formSection === "imovel" ? (
              <FormSection title="Imóvel">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label>Imóvel da proposta</Label>
                    <Popover
                      modal
                      open={imovelPickerOpen}
                      onOpenChange={setImovelPickerOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={imovelPickerOpen}
                          className="h-10 w-full justify-between font-normal"
                        >
                          <span className="truncate">
                            {imovelSelecionado
                              ? rotuloImovelForm(imovelSelecionado.imovel)
                              : form.empreendimentoId
                                ? filteredEmpreendimentos.find(
                                    (item) => item.id === form.empreendimentoId,
                                  )?.nome ?? "Empreendimento selecionado"
                                : "Buscar captação, usado ou empreendimento..."}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-(--radix-popover-trigger-width) p-0"
                        align="start"
                        onWheel={(e) => e.stopPropagation()}
                      >
                        <Command>
                          <CommandInput placeholder="Rua, bairro, proprietário ou empreendimento..." />
                          <CommandList>
                            <CommandEmpty>Nenhum imóvel encontrado.</CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="nenhum imovel"
                                onSelect={() => {
                                  setForm((f) => ({
                                    ...f,
                                    vinculoImovelId: "",
                                    empreendimentoId: "",
                                  }));
                                  setImovelPickerOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    !form.vinculoImovelId && !form.empreendimentoId
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                Nenhum
                              </CommandItem>
                            </CommandGroup>
                            <CommandGroup heading="Captações">
                              {captacoesUnicas.map((item) => {
                                const label = rotuloImovelForm(item.imovel);
                                const tipo =
                                  CAPTACAO_IMOVEL_TIPO_LABEL[
                                    item.imovel.tipo as CaptacaoImovelTipo
                                  ] ?? item.imovel.tipo;
                                return (
                                  <CommandItem
                                    key={`cap-${item.imovelId}`}
                                    value={`captacao ${label} ${tipo} ${item.imovel.proprietario?.nome ?? ""} ${item.funilEtapa?.label ?? ""}`}
                                    onSelect={() => {
                                      setForm((f) => ({
                                        ...f,
                                        vinculoImovelId: item.imovelId,
                                        empreendimentoId: "",
                                        construtoraId: "",
                                      }));
                                      setImovelPickerOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        form.vinculoImovelId === item.imovelId
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <span className="truncate">
                                      {label}
                                      <span className="block text-[11px] text-muted-foreground">
                                        {[tipo, item.funilEtapa?.label, item.imovel.proprietario?.nome]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </span>
                                    </span>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                            <CommandGroup heading="Vendas de usados">
                              {usadosCatalogo.map((item) => {
                                const label = rotuloImovelForm(item.imovel);
                                return (
                                  <CommandItem
                                    key={`usado-${item.id}`}
                                    value={`usado ${label} ${item.status} ${item.imovel.proprietario?.nome ?? ""}`}
                                    onSelect={() => {
                                      setForm((f) => ({
                                        ...f,
                                        vinculoImovelId: item.imovel.id,
                                        empreendimentoId: "",
                                        construtoraId: "",
                                      }));
                                      setImovelPickerOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        form.vinculoImovelId === item.imovel.id
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <span className="truncate">
                                      {label}
                                      <span className="block text-[11px] text-muted-foreground">
                                        {[
                                          VENDA_STATUS_LABEL[item.status] ?? item.status,
                                          item.imovel.proprietario?.nome,
                                        ]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </span>
                                    </span>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                            <CommandGroup heading="Empreendimentos">
                              {empreendimentos
                                .filter((item) => item.ativo !== false)
                                .map((item) => (
                                  <CommandItem
                                    key={`emp-${item.id}`}
                                    value={`empreendimento ${item.nome} ${item.cidade ?? ""} ${item.endereco ?? ""}`}
                                    onSelect={() => {
                                      setForm((f) => ({
                                        ...f,
                                        vinculoImovelId: "",
                                        empreendimentoId: item.id,
                                        construtoraId: item.construtoraId ?? f.construtoraId,
                                      }));
                                      setImovelPickerOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        form.empreendimentoId === item.id
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <span className="truncate">
                                      {item.nome}
                                      <span className="block text-[11px] text-muted-foreground">
                                        {item.cidade || "Sem cidade"}
                                      </span>
                                    </span>
                                  </CommandItem>
                                ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>Construtora</Label>
                      {canQuickCreateEmpreendimento && (
                        <Button
                          type="button"
                          variant="link"
                          className="h-auto p-0 text-xs"
                          onClick={() => setQuickOpen(true)}
                        >
                          + Nova construtora
                        </Button>
                      )}
                    </div>
                    <Select
                      value={form.construtoraId || "__none__"}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          construtoraId: v === "__none__" ? "" : v,
                          empreendimentoId: "",
                          vinculoImovelId: "",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Construtora" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Nenhuma</SelectItem>
                        {construtoras.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>Empreendimento</Label>
                      {canQuickCreateEmpreendimento && (
                        <Button
                          type="button"
                          variant="link"
                          className="h-auto p-0 text-xs"
                          onClick={openQuickEmpreendimento}
                        >
                          + Novo empreendimento
                        </Button>
                      )}
                    </div>
                    <Select
                      value={form.empreendimentoId || "__none__"}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          empreendimentoId: v === "__none__" ? "" : v,
                          vinculoImovelId: "",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Empreendimento" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Nenhum</SelectItem>
                        {filteredEmpreendimentos.map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="unidade">Unidade</Label>
                    <Input
                      id="unidade"
                      value={form.unidade}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, unidade: e.target.value }))
                      }
                      placeholder="Ex.: 802"
                    />
                  </div>
                  {isManager && !propostaSoMinha && (
                    <div className="space-y-1.5">
                      <Label>Corretor</Label>
                      <Select
                        value={form.corretorId || "__none__"}
                        onValueChange={(v) =>
                          setForm((f) => ({
                            ...f,
                            corretorId: v === "__none__" ? "" : v,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Corretor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">Não definido</SelectItem>
                          {corretorOptions.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </FormSection>
            ) : null}

            {formSection === "valores" ? (
              <FormSection title="Composição financeira">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="valor">Valor de venda (R$) *</Label>
                    <Input
                      id="valor"
                      inputMode="numeric"
                      value={form.valor}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          valor: maskMoneyInput(e.target.value),
                        }))
                      }
                      placeholder="0,00"
                      required
                    />
                  </div>

                  <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-2">
                    <div>
                      <Label
                        htmlFor="desconto"
                        className="text-amber-900 dark:text-amber-200"
                      >
                        Desconto do empreendimento (R$)
                      </Label>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Valor de destaque no relatório. A composição deve fechar
                        no valor com desconto.
                      </p>
                    </div>
                    <Input
                      id="desconto"
                      inputMode="numeric"
                      value={form.desconto}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          desconto: maskMoneyInput(e.target.value),
                        }))
                      }
                      placeholder="0,00"
                      className="border-amber-500/40 bg-background"
                    />
                    {moneyOrZero(form.desconto) > 0 ? (
                      <p className="text-xs text-amber-900/80 dark:text-amber-200/80 tabular-nums">
                        Valor com desconto: {brl(formValorLiquido)}
                      </p>
                    ) : null}
                  </div>

                  <ValoresVariaveisEditor
                    id="sinais"
                    title="Sinal"
                    valores={form.sinais}
                    datas={form.sinaisDatas}
                    nomes={form.sinaisNomes}
                    onChange={(sinais, sinaisDatas, sinaisNomes) =>
                      setForm((f) => ({
                        ...f,
                        sinais,
                        sinaisDatas,
                        sinaisNomes,
                      }))
                    }
                  />

                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="financiamento"
                      label="Financiamento (R$)"
                      value={form.financiamento}
                      onChange={(value) =>
                        setForm((f) => ({ ...f, financiamento: value }))
                      }
                    />
                  </div>
                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="mcmv"
                      label="MCMV (R$)"
                      value={form.mcmv}
                      onChange={(value) =>
                        setForm((f) => ({ ...f, mcmv: value }))
                      }
                    />
                  </div>
                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="moraBem"
                      label="Morar Bem (R$)"
                      value={form.moraBem}
                      onChange={(value) =>
                        setForm((f) => ({ ...f, moraBem: value }))
                      }
                    />
                  </div>
                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="fgts"
                      label="FGTS (R$)"
                      value={form.fgts}
                      onChange={(value) =>
                        setForm((f) => ({ ...f, fgts: value }))
                      }
                    />
                  </div>
                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="parcelaCaixa"
                      label="Parcela de Financiamento (R$)"
                      value={form.parcelaCaixa}
                      onChange={(value) =>
                        setForm((f) => ({ ...f, parcelaCaixa: value }))
                      }
                    />
                  </div>

                  <ParcelasQtyValueEditor
                    allowExtras
                    id="intercaladas"
                    title={labelValorProposta(
                      "intercaladas",
                      form.intercaladasTipo,
                    )}
                    value={form.intercaladas}
                    onChange={(next) =>
                      setForm((f) => ({ ...f, intercaladas: next }))
                    }
                  >
                    <div className="mt-3 space-y-1.5">
                      <Label>Nome das intercaladas</Label>
                      <Select
                        value={form.intercaladasTipo || "intercaladas"}
                        onValueChange={(value) =>
                          setForm((f) => ({
                            ...f,
                            intercaladasTipo:
                              value === "intercaladas" ? "" : value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="intercaladas">
                            Intercaladas
                          </SelectItem>
                          {INTERCALADAS_TIPOS.map((tipo) => (
                            <SelectItem key={tipo} value={tipo}>
                              {INTERCALADAS_TIPO_LABEL[tipo]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </ParcelasQtyValueEditor>
                  <ParcelasQtyValueEditor
                    allowExtras
                    id="preChaves"
                    title="Pré-chaves"
                    value={form.preChaves}
                    onChange={(next) =>
                      setForm((f) => ({ ...f, preChaves: next }))
                    }
                  />
                  <ParcelasQtyValueEditor
                    allowExtras
                    id="posChaves"
                    title="Pós-chaves"
                    value={form.posChaves}
                    onChange={(next) =>
                      setForm((f) => ({ ...f, posChaves: next }))
                    }
                  />

                  <div className="grid gap-2 rounded-lg border border-border/60 bg-muted/30 p-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-muted-foreground">
                        Total
                      </span>
                      <span className="font-semibold tabular-nums">
                        {brl(formTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-muted-foreground">
                        Diferença
                      </span>
                      <span
                        className={cn(
                          "font-semibold tabular-nums",
                          formDiferenca === 0
                            ? "text-emerald-700 dark:text-emerald-300"
                            : formDiferenca < 0
                              ? "text-destructive"
                              : "text-amber-800 dark:text-amber-300",
                        )}
                      >
                        {brl(formDiferenca)}
                      </span>
                    </div>
                    <p className="sm:col-span-2 text-[11px] text-muted-foreground">
                      Total = soma dos campos + (quantidade × valor) das
                      parcelas. Diferença = (valor de venda − desconto) − total.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Status</Label>
                      <Select
                        value={form.status}
                        onValueChange={(v) =>
                          setForm((f) => ({
                            ...f,
                            status: v as PropostaStatus,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.filter(
                            (o) => o.value !== "todos",
                          ).map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="validade">Validade</Label>
                      <Input
                        id="validade"
                        type="date"
                        value={form.validade}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, validade: e.target.value }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="observacao">Observação</Label>
                      <Textarea
                        id="observacao"
                        value={form.observacao}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, observacao: e.target.value }))
                        }
                        rows={3}
                      />
                    </div>
                  </div>
                </div>
              </FormSection>
            ) : null}

            {formSection === "despesas" ? (
              <div className="space-y-5">
                <FormSection title="Despesas da aquisição">
                  <p className="text-[11px] text-muted-foreground">
                    Opcional. A proposta pode ser salva sem nenhum destes campos.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DespesaGratisField
                      id="itbi"
                      label="ITBI (R$)"
                      value={form.itbi}
                      gratis={form.itbiGratis}
                      onValue={(itbi) => setForm((f) => ({ ...f, itbi }))}
                      onGratis={(itbiGratis) =>
                        setForm((f) => ({ ...f, itbiGratis }))
                      }
                    />
                    <DespesaGratisField
                      id="registro"
                      label="Registro (R$)"
                      value={form.registro}
                      gratis={form.registroGratis}
                      onValue={(registro) =>
                        setForm((f) => ({ ...f, registro }))
                      }
                      onGratis={(registroGratis) =>
                        setForm((f) => ({ ...f, registroGratis }))
                      }
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="tac">TAC (R$)</Label>
                      <Input
                        id="tac"
                        inputMode="numeric"
                        value={form.tac}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            tac: maskMoneyInput(e.target.value),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                  </div>
                  <div className="space-y-3 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3">
                    <div>
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        INCC
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-amber-950/80 dark:text-amber-100/80">
                        {PROPOSTA_INCC_TEXTO}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        IGP-M + 1% pós-chaves
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-amber-950/80 dark:text-amber-100/80">
                        {PROPOSTA_IGPM_TEXTO}
                      </p>
                    </div>
                  </div>
                </FormSection>

                <FormSection title="Evolução de obra">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="evolucaoParcelas">
                        Quantidade de meses
                      </Label>
                      <Input
                        id="evolucaoParcelas"
                        inputMode="numeric"
                        value={form.evolucaoParcelas}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            evolucaoParcelas: e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 3),
                          }))
                        }
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="evolucaoInicial">
                        Mês inicial (R$)
                      </Label>
                      <Input
                        id="evolucaoInicial"
                        inputMode="numeric"
                        value={form.evolucaoInicial}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            evolucaoInicial: maskMoneyInput(e.target.value),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="evolucaoFinal">Mês final (R$)</Label>
                      <Input
                        id="evolucaoFinal"
                        inputMode="numeric"
                        value={form.evolucaoFinal}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            evolucaoFinal: maskMoneyInput(e.target.value),
                          }))
                        }
                        placeholder="0,00"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {PROPOSTA_EVOLUCAO_OBSERVACAO}
                  </p>
                </FormSection>
              </div>
            ) : null}
            {editingId ? (
              <DocumentosPanel
                entityType="proposta"
                entityId={editingId}
                categoria="proposta"
                extraVinculo={
                  form.leadId
                    ? { entityType: "lead", entityId: form.leadId }
                    : undefined
                }
                title="PDF da proposta"
              />
            ) : null}
          </form>
          <div className="hidden min-h-0 lg:block lg:h-full">
            <PropostaFormPreview
              form={form}
              total={formTotal}
              companyName={tenant?.name?.trim() || "Imobiliária"}
              logoUrl={logoUrl}
              accent={tenant?.primaryColor}
              codigo={
                (editingId
                  ? items.find((item) => item.id === editingId)?.codigo
                  : undefined) ?? "NOVA PROPOSTA"
              }
              data={
                editingId
                  ? formatPropostaDate(
                      items.find((item) => item.id === editingId)?.createdAt,
                    )
                  : new Date().toLocaleDateString("pt-BR")
              }
              subtitulo={
                [
                  empreendimentos.find(
                    (item) => item.id === form.empreendimentoId,
                  )?.nome,
                  form.unidade.trim() ? `Un. ${form.unidade.trim()}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "PROPOSTA COMERCIAL"
              }
            />
          </div>
        </FormDialogBody>
      </FormDialogShell>

      <FormDialogShell
        open={quickOpen}
        onOpenChange={setQuickOpen}
        icon={<Building className="w-5 h-5" />}
        title="Nova construtora"
      >
        <form
          onSubmit={handleQuickCreate}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="propostaQuickNome">Nome *</Label>
                <Input
                  id="propostaQuickNome"
                  value={quickNome}
                  onChange={(e) => setQuickNome(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="propostaQuickContato">Contato</Label>
                <Input
                  id="propostaQuickContato"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={PHONE_PLACEHOLDER}
                  value={quickContato}
                  onChange={(e) => setQuickContato(formatPhone(e.target.value))}
                  maxLength={15}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="propostaQuickCor">Cor do nome</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="propostaQuickCor"
                    type="color"
                    value={quickCor || "#3b82f6"}
                    onChange={(e) => setQuickCor(e.target.value)}
                    title={catalogColorName(quickCor || "#3b82f6")}
                    aria-label={`Cor atual: ${catalogColorName(quickCor || "#3b82f6")}`}
                    className="h-10 w-14 cursor-pointer p-1"
                  />
                  <Input
                    value={quickCor}
                    onChange={(e) => setQuickCor(e.target.value)}
                    placeholder="#3b82f6"
                    maxLength={7}
                    className="max-w-35 font-mono text-sm"
                  />
                  {quickNome.trim() && quickCor ? (
                    <Badge
                      variant="secondary"
                      className="border-transparent"
                      style={construtoraBadgeStyle(quickCor)}
                    >
                      {quickNome.trim()}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {CONSTRUTORA_CORES_PRESET.map((hex) => (
                    <ColorSwatchButton
                      key={hex}
                      name={catalogColorName(hex)}
                      selected={quickCor?.toLowerCase() === hex.toLowerCase()}
                      className="h-6 w-6 rounded-md border border-border"
                      style={{ backgroundColor: hex }}
                      onClick={() => setQuickCor(hex)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQuickOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={quickSaving} loadingText="Criando...">
              Criar
            </Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={empOpen}
        onOpenChange={setEmpOpen}
        icon={<Building2 className="w-5 h-5" />}
        title="Novo empreendimento"
      >
        <form
          onSubmit={handleQuickCreateEmpreendimento}
          className="flex flex-col flex-1 min-h-0"
        >
          <FormDialogBody>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="propostaEmpNome">Nome *</Label>
                <Input
                  id="propostaEmpNome"
                  value={empNome}
                  onChange={(e) => setEmpNome(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="propostaEmpCidade">Cidade</Label>
                <Input
                  id="propostaEmpCidade"
                  value={empCidade}
                  onChange={(e) => setEmpCidade(e.target.value)}
                />
              </div>
              <CorPicker
                id="propostaEmpCor"
                value={empCor}
                onChange={setEmpCor}
                previewLabel={empNome}
              />
            </div>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEmpOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={empSaving} loadingText="Criando...">
              Criar
            </Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={usadoCreateOpen}
        onOpenChange={setUsadoCreateOpen}
        className="max-w-7xl"
        contentClassName="flex min-h-0 flex-col !overflow-hidden"
        icon={<Home className="size-5" />}
        title="Nova proposta de usado"
        description="Proposta de imóvel pronto. Nome e valor total são obrigatórios."
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void downloadPropostaPdfCliente(propostaDoUsado(), pdfBrand).then(() =>
                  toast.success("Relatório visual baixado"),
                )
              }
            >
              <Download className="mr-1 h-4 w-4" />
              Relatório visual
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void downloadPropostaPdfCorretor(propostaDoUsado(), pdfBrand).then(() =>
                  toast.success("Ficha para assinatura baixada"),
                )
              }
            >
              <Download className="mr-1 h-4 w-4" />
              Ficha para assinatura
            </Button>
            <Button type="button" variant="outline" onClick={() => setUsadoCreateOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="proposta-usado-form"
              loading={usadoSaving}
              loadingText="Criando..."
            >
              Criar proposta
            </Button>
          </FormDialogActions>
        }
      >
          <FormDialogBody className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:h-full lg:grid-cols-[minmax(28rem,1fr)_minmax(28rem,1.25fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:space-y-0">
          <form id="proposta-usado-form" className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] lg:h-full" onSubmit={(e) => void salvarPropostaUsado(e)}>
            <div className="flex flex-wrap gap-1.5 rounded-xl border bg-muted/30 p-2">
              {USADO_SECOES.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={usadoSecao === item.id ? "default" : "ghost"}
                  className="h-auto min-h-9 min-w-[6.75rem] flex-1 basis-[calc(50%-0.375rem)] justify-center whitespace-normal px-2.5 py-1.5 text-center leading-tight sm:basis-[calc(33.333%-0.375rem)]"
                  onClick={() => setUsadoSecao(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            {usadoSecao === "proponente" ? (
              <FormSection title="Proponente">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Lead</Label>
                    <Select
                      value={usadoForm.leadId || undefined}
                      onValueChange={(leadId) => {
                        const pessoa = contatosProposta.find((item) => item.id === leadId);
                        if (pessoa) {
                          setUsadoForm((f) => patchUsadoFromLead(f, pessoa));
                        } else {
                          setUsadoForm((f) => ({ ...f, leadId }));
                        }
                        void fetchLeadById(leadId)
                          .then((api) => {
                            setUsadoForm((f) =>
                              f.leadId === leadId
                                ? patchUsadoFromLead(f, api)
                                : f,
                            );
                          })
                          .catch(() => {
                            /* mantém o que já veio da lista */
                          });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Opcional" />
                      </SelectTrigger>
                      <SelectContent>
                        {contatosProposta.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <CampoUsado label="Nome *" value={usadoForm.nome} onChange={(nome) => setUsadoForm((f) => ({ ...f, nome }))} />
                  <CampoUsado label="Telefone" value={usadoForm.telefone} onChange={(telefone) => setUsadoForm((f) => ({ ...f, telefone }))} />
                  <CampoUsado label="E-mail" value={usadoForm.email} onChange={(email) => setUsadoForm((f) => ({ ...f, email }))} />
                  <CampoUsado label="CPF/CNPJ" value={usadoForm.cpf} onChange={(cpf) => setUsadoForm((f) => ({ ...f, cpf }))} />
                  <CampoUsado label="Identidade" value={usadoForm.identidade} onChange={(identidade) => setUsadoForm((f) => ({ ...f, identidade }))} />
                  <CampoUsado label="UF da identidade" value={usadoForm.identidadeUf} onChange={(identidadeUf) => setUsadoForm((f) => ({ ...f, identidadeUf }))} />
                  <CampoUsado label="Emissão da identidade" value={usadoForm.identidadeEmissao} onChange={(identidadeEmissao) => setUsadoForm((f) => ({ ...f, identidadeEmissao }))} />
                  <CampoUsado label="Nascimento" type="date" value={usadoForm.nascimento} onChange={(nascimento) => setUsadoForm((f) => ({ ...f, nascimento }))} />
                  <CampoUsado label="Nacionalidade" value={usadoForm.nacionalidade} onChange={(nacionalidade) => setUsadoForm((f) => ({ ...f, nacionalidade }))} />
                  <CampoUsado label="Estado civil" value={usadoForm.estadoCivil} onChange={(estadoCivil) => setUsadoForm((f) => ({ ...f, estadoCivil }))} />
                  <CampoUsado label="Profissão" value={usadoForm.profissao} onChange={(profissao) => setUsadoForm((f) => ({ ...f, profissao }))} />
                  <CampoUsado label="Renda" value={usadoForm.renda} onChange={(renda) => setUsadoForm((f) => ({ ...f, renda: maskMoneyInput(renda) }))} />
                  <CampoUsado label="Endereço residencial" value={usadoForm.endereco} onChange={(endereco) => setUsadoForm((f) => ({ ...f, endereco }))} className="sm:col-span-2" />
                  <CampoUsado label="Bairro" value={usadoForm.bairro} onChange={(bairro) => setUsadoForm((f) => ({ ...f, bairro }))} />
                  <CampoUsado label="Cidade" value={usadoForm.cidade} onChange={(cidade) => setUsadoForm((f) => ({ ...f, cidade }))} />
                  <CampoUsado label="CEP" value={usadoForm.cep} onChange={(cep) => setUsadoForm((f) => ({ ...f, cep }))} />
                  <div className="space-y-1.5">
                    <Label>Responsável *</Label>
                    <Select
                      value={usadoForm.responsavelId}
                      onValueChange={(responsavelId) =>
                        setUsadoForm((f) => ({ ...f, responsavelId }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {responsaveisUsado.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </FormSection>
            ) : null}
            {usadoSecao === "conjuge" ? (
              <FormSection title="Proponente 02">
                <div className="grid gap-3 sm:grid-cols-2">
                  <CampoUsado label="Nome" value={usadoForm.conjugeNome} onChange={(conjugeNome) => setUsadoForm((f) => ({ ...f, conjugeNome }))} className="sm:col-span-2" />
                  <CampoUsado label="Identidade" value={usadoForm.conjugeIdentidade} onChange={(conjugeIdentidade) => setUsadoForm((f) => ({ ...f, conjugeIdentidade }))} />
                  <CampoUsado label="Endereço" value={usadoForm.conjugeEndereco} onChange={(conjugeEndereco) => setUsadoForm((f) => ({ ...f, conjugeEndereco }))} className="sm:col-span-2" />
                  <CampoUsado label="Bairro" value={usadoForm.conjugeBairro} onChange={(conjugeBairro) => setUsadoForm((f) => ({ ...f, conjugeBairro }))} />
                  <CampoUsado label="Cidade" value={usadoForm.conjugeCidade} onChange={(conjugeCidade) => setUsadoForm((f) => ({ ...f, conjugeCidade }))} />
                  <CampoUsado label="CEP" value={usadoForm.conjugeCep} onChange={(conjugeCep) => setUsadoForm((f) => ({ ...f, conjugeCep }))} />
                  <CampoUsado label="E-mail" value={usadoForm.conjugeEmail} onChange={(conjugeEmail) => setUsadoForm((f) => ({ ...f, conjugeEmail }))} />
                  <CampoUsado label="Telefone" value={usadoForm.conjugeTelefone} onChange={(conjugeTelefone) => setUsadoForm((f) => ({ ...f, conjugeTelefone }))} />
                  <CampoUsado label="Órgão expedidor" value={usadoForm.conjugeOrgao} onChange={(conjugeOrgao) => setUsadoForm((f) => ({ ...f, conjugeOrgao }))} />
                  <CampoUsado label="CPF/CNPJ" value={usadoForm.conjugeCpf} onChange={(conjugeCpf) => setUsadoForm((f) => ({ ...f, conjugeCpf }))} />
                  <CampoUsado label="Nascimento" type="date" value={usadoForm.conjugeNascimento} onChange={(conjugeNascimento) => setUsadoForm((f) => ({ ...f, conjugeNascimento }))} />
                  <CampoUsado label="Renda" value={usadoForm.conjugeRenda} onChange={(conjugeRenda) => setUsadoForm((f) => ({ ...f, conjugeRenda: maskMoneyInput(conjugeRenda) }))} />
                  <CampoUsado label="Nacionalidade" value={usadoForm.conjugeNacionalidade} onChange={(conjugeNacionalidade) => setUsadoForm((f) => ({ ...f, conjugeNacionalidade }))} />
                  <CampoUsado label="Estado civil" value={usadoForm.conjugeEstadoCivil} onChange={(conjugeEstadoCivil) => setUsadoForm((f) => ({ ...f, conjugeEstadoCivil }))} />
                  <CampoUsado label="Profissão" value={usadoForm.conjugeProfissao} onChange={(conjugeProfissao) => setUsadoForm((f) => ({ ...f, conjugeProfissao }))} />
                </div>
              </FormSection>
            ) : null}
            {usadoSecao === "imovel" ? (
              <FormSection title="Imóvel">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Imóvel da proposta</Label>
                    <Popover
                      modal
                      open={usadoImovelPickerOpen}
                      onOpenChange={setUsadoImovelPickerOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={usadoImovelPickerOpen}
                          className="h-10 w-full justify-between font-normal"
                        >
                          <span className="truncate">
                            {usadoForm.imovelDescricao.trim() ||
                              "Buscar captação ou usado, ou descrever abaixo..."}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-(--radix-popover-trigger-width) p-0"
                        align="start"
                        onWheel={(e) => e.stopPropagation()}
                      >
                        <Command>
                          <CommandInput placeholder="Rua, bairro, título ou proprietário..." />
                          <CommandList>
                            <CommandEmpty>Nenhum imóvel encontrado.</CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="nenhum imovel"
                                onSelect={() => {
                                  setUsadoForm((f) => ({
                                    ...f,
                                    vendaId: "",
                                    imovelDescricao: "",
                                  }));
                                  setUsadoImovelPickerOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    !usadoForm.vendaId && !usadoForm.imovelDescricao
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                Sem imóvel vinculado
                              </CommandItem>
                            </CommandGroup>
                            <CommandGroup heading="Vendas de usados">
                              {usadosCatalogo.map((venda) => {
                                const label = rotuloImovelForm(venda.imovel);
                                return (
                                  <CommandItem
                                    key={`usado-${venda.id}`}
                                    value={`usado ${label} ${venda.imovel.titulo} ${venda.imovel.proprietario?.nome ?? ""} ${venda.status}`}
                                    onSelect={() => {
                                      setUsadoForm((f) => ({
                                        ...f,
                                        vendaId: venda.id,
                                        imovelDescricao: label,
                                        valor:
                                          f.valor ||
                                          (venda.precoVenda != null
                                            ? formatMoneyInput(venda.precoVenda)
                                            : venda.imovel.valor != null
                                              ? formatMoneyInput(venda.imovel.valor)
                                              : f.valor),
                                      }));
                                      setUsadoImovelPickerOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        usadoForm.vendaId === venda.id
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <span className="truncate">
                                      {label}
                                      <span className="block text-[11px] text-muted-foreground">
                                        {[
                                          VENDA_STATUS_LABEL[venda.status] ?? venda.status,
                                          venda.imovel.proprietario?.nome,
                                        ]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </span>
                                    </span>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                            <CommandGroup heading="Captações">
                              {captacoesUnicas
                                .filter(
                                  (item) =>
                                    !usadosCatalogo.some(
                                      (venda) => venda.imovel.id === item.imovelId,
                                    ),
                                )
                                .map((item) => {
                                  const label = rotuloImovelForm(item.imovel);
                                  const tipo =
                                    CAPTACAO_IMOVEL_TIPO_LABEL[
                                      item.imovel.tipo as CaptacaoImovelTipo
                                    ] ?? item.imovel.tipo;
                                  return (
                                    <CommandItem
                                      key={`cap-${item.imovelId}`}
                                      value={`captacao ${label} ${item.imovel.titulo} ${tipo} ${item.imovel.proprietario?.nome ?? ""}`}
                                      onSelect={() => {
                                        setUsadoForm((f) => ({
                                          ...f,
                                          vendaId: "",
                                          imovelDescricao: label,
                                          valor:
                                            f.valor ||
                                            (item.imovel.valor != null
                                              ? formatMoneyInput(item.imovel.valor)
                                              : f.valor),
                                        }));
                                        setUsadoImovelPickerOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          !usadoForm.vendaId &&
                                            usadoForm.imovelDescricao === label
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                      <span className="truncate">
                                        {label}
                                        <span className="block text-[11px] text-muted-foreground">
                                          {[tipo, item.funilEtapa?.label, item.imovel.proprietario?.nome]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </span>
                                      </span>
                                    </CommandItem>
                                  );
                                })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <CampoUsado
                    label="Descrição do imóvel"
                    value={usadoForm.imovelDescricao}
                    onChange={(imovelDescricao) =>
                      setUsadoForm((f) => ({ ...f, imovelDescricao }))
                    }
                    className="sm:col-span-2"
                  />
                  <p className="sm:col-span-2 text-[11px] text-muted-foreground">
                    Se o imóvel ainda não estiver na lista, descreva o endereço ou o nome da negociação.
                  </p>
                  <CampoUsado label="Corretor e CRECI" value={usadoForm.corretorCreci} onChange={(corretorCreci) => setUsadoForm((f) => ({ ...f, corretorCreci }))} />
                  <CampoUsado label="Local e data" value={usadoForm.localData} onChange={(localData) => setUsadoForm((f) => ({ ...f, localData }))} />
                </div>
              </FormSection>
            ) : null}
            {usadoSecao === "valores" ? (
              <FormSection title="Composição financeira">
                <div className="space-y-4">
                  <CampoUsado
                    label="Valor total do imóvel *"
                    value={usadoForm.valor}
                    onChange={(valor) =>
                      setUsadoForm((f) => ({ ...f, valor: maskMoneyInput(valor) }))
                    }
                  />
                  <ValoresVariaveisEditor
                    id="usado-sinais"
                    title="Sinal"
                    valores={usadoForm.sinais}
                    datas={usadoForm.sinaisDatas}
                    nomes={usadoForm.sinaisNomes}
                    onChange={(sinais, sinaisDatas, sinaisNomes) =>
                      setUsadoForm((f) => ({
                        ...f,
                        sinais,
                        sinaisDatas,
                        sinaisNomes,
                      }))
                    }
                  />
                  <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
                    <MoneyField
                      id="usado-financiamento"
                      label="Financiamento (R$)"
                      value={usadoForm.financiamento}
                      onChange={(financiamento) =>
                        setUsadoForm((f) => ({ ...f, financiamento }))
                      }
                    />
                  </div>
                  <ParcelasQtyValueEditor
                    allowExtras
                    id="usado-intercaladas"
                    title={labelValorProposta(
                      "intercaladas",
                      usadoForm.intercaladasTipo,
                    )}
                    value={usadoForm.intercaladas}
                    onChange={(intercaladas) =>
                      setUsadoForm((f) => ({ ...f, intercaladas }))
                    }
                  >
                    <div className="mt-3 space-y-1.5">
                      <Label>Nome das parcelas</Label>
                      <Input
                        value={usadoForm.intercaladasTipo}
                        placeholder="Ex.: Parcelas com o proprietário"
                        onChange={(e) =>
                          setUsadoForm((f) => ({
                            ...f,
                            intercaladasTipo: e.target.value.slice(0, 80),
                          }))
                        }
                      />
                    </div>
                  </ParcelasQtyValueEditor>
                  <div className="grid gap-2 rounded-lg border border-border/60 bg-muted/30 p-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-muted-foreground">Total</span>
                      <span className="font-semibold tabular-nums">
                        {brl(formComposicaoTotal(formularioDoUsado(usadoForm)))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-muted-foreground">Diferença</span>
                      <span className="font-semibold tabular-nums">
                        {brl(
                          moneyOrZero(usadoForm.valor) -
                            formComposicaoTotal(formularioDoUsado(usadoForm)),
                        )}
                      </span>
                    </div>
                    <p className="sm:col-span-2 text-[11px] text-muted-foreground">
                      Use intercaladas para parcelas combinadas direto com o proprietário.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Observações</Label>
                    <Textarea
                      value={usadoForm.observacoes}
                      onChange={(e) =>
                        setUsadoForm((f) => ({ ...f, observacoes: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </FormSection>
            ) : null}
            {usadoSecao === "despesas" ? (
              <div className="space-y-5">
                <FormSection title="Despesas da aquisição">
                  <p className="text-[11px] text-muted-foreground">
                    Opcional. A proposta pode ser salva sem nenhum destes campos.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {USADO_DESPESAS.map((item) => (
                      <DespesaGratisField
                        key={item.valor}
                        id={`usado-${item.valor}`}
                        label={item.label}
                        value={usadoForm[item.valor]}
                        gratis={usadoForm[item.gratis]}
                        onValue={(valor) =>
                          setUsadoForm((f) => ({ ...f, [item.valor]: valor }))
                        }
                        onGratis={(gratis) =>
                          setUsadoForm((f) => ({ ...f, [item.gratis]: gratis }))
                        }
                      />
                    ))}
                  </div>
                </FormSection>
              </div>
            ) : null}
          </form>
            <div className="hidden min-h-0 lg:block lg:h-full">
              <PropostaFormPreview
                form={formularioDoUsado(usadoForm)}
                usado
                segundoProponente={usadoForm.conjugeNome}
                total={moneyOrZero(usadoForm.valor)}
                companyName={tenant?.name?.trim() || "Imobiliária"}
                logoUrl={logoUrl}
                accent={tenant?.primaryColor}
                codigo="NOVA PROPOSTA"
                data={new Date().toLocaleDateString("pt-BR")}
                subtitulo={
                  usadoForm.imovelDescricao.trim() ||
                  (usadosCatalogo.find((item) => item.id === usadoForm.vendaId)
                    ? rotuloImovelForm(
                        usadosCatalogo.find((item) => item.id === usadoForm.vendaId)!.imovel,
                      )
                    : "IMÓVEL PRONTO")
                }
              />
            </div>
            </FormDialogBody>
      </FormDialogShell>

      <FormDialogShell
        open={Boolean(usadoAberto)}
        onOpenChange={(openDialog) => {
          if (!openDialog) setUsadoAberto(null);
        }}
        icon={<FileText className="size-5" />}
        title={usadoAberto?.interessado.nome ?? "Proposta de usado"}
        description={
          usadoAberto ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={classeStatusUsado(usadoAberto.status)}
              >
                {USADO_PROPOSTA_STATUS_LABEL[usadoAberto.status]}
              </Badge>
              <span>Detalhes da proposta de usado</span>
            </span>
          ) : undefined
        }
        className="max-w-3xl"
        footer={
          usadoAberto ? (
            <FormDialogActions>
              <Button type="button" variant="outline" onClick={() => setUsadoAberto(null)}>
                Fechar
              </Button>
              {usadoAberto.vendaUsado?.id ? (
                <Button type="button" variant="outline" asChild>
                  <Link
                    to="/imoveis-usados/vendas/$id"
                    params={{ id: usadoAberto.vendaUsado.id }}
                  >
                    Abrir venda
                  </Link>
                </Button>
              ) : null}
              {usadoAberto.status !== "aceita" && usadoAberto.status !== "recusada" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void alterarStatusUsado("recusada")}
                  >
                    <XCircle className="mr-1 size-4" />
                    Recusar
                  </Button>
                  <Button type="button" onClick={() => void alterarStatusUsado("aceita")}>
                    <CheckCircle2 className="mr-1 size-4" />
                    Aceitar
                  </Button>
                </>
              ) : null}
            </FormDialogActions>
          ) : undefined
        }
      >
        {usadoAberto ? (
          <FormDialogBody>
            <FormSection title="Cliente e imóvel">
              <div className="grid gap-4 sm:grid-cols-2">
                <DetailField label="Interessado" value={usadoAberto.interessado.nome} />
                <DetailField label="Corretor" value={usadoAberto.responsavel.name} />
                <DetailField
                  label="Imóvel"
                  value={
                    usadoAberto.vendaUsado?.imovel.titulo ||
                    textoFichaUsado(usadoAberto.ficha, "imovelDescricao") ||
                    "Imóvel usado"
                  }
                />
                <DetailField
                  label="Cidade"
                  value={usadoAberto.vendaUsado?.imovel.cidade || "—"}
                />
                <DetailField
                  label="Criada em"
                  value={formatPropostaDate(usadoAberto.createdAt)}
                />
                <DetailField label="Observações" value={usadoAberto.observacoes || "—"} />
              </div>
            </FormSection>
            <FormSection title="Valores">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border/60 bg-muted/25 px-4 py-3">
                  <div className="text-xs text-muted-foreground">Valor atual</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums">
                    {brl(usadoAberto.valorAtual ?? usadoAberto.valor)}
                  </div>
                </div>
                <DetailField label="Entrada" value={usadoAberto.entrada != null ? brl(usadoAberto.entrada) : "—"} />
                <DetailField
                  label="Financiamento"
                  value={
                    usadoAberto.valorFinanciamento != null
                      ? brl(usadoAberto.valorFinanciamento)
                      : "—"
                  }
                />
              </div>
              {listaNumeroFichaUsado(usadoAberto.ficha, "sinais").length > 0 ? (
                <div className="mt-3 space-y-1">
                  <div className="text-xs text-muted-foreground">Sinais</div>
                  {listaNumeroFichaUsado(usadoAberto.ficha, "sinais").map((valor, index) => (
                    <div key={`sinal-${index}`} className="text-sm">
                      {(listaTextoFichaUsado(usadoAberto.ficha, "sinaisNomes")[index] || "Sinal") +
                        " · " +
                        brl(valor)}
                    </div>
                  ))}
                </div>
              ) : null}
              {listaNumeroFichaUsado(usadoAberto.ficha, "intercaladas").length > 0 ? (
                <DetailField
                  label={labelValorProposta(
                    "intercaladas",
                    textoFichaUsado(usadoAberto.ficha, "intercaladasTipo"),
                  )}
                  value={`${listaNumeroFichaUsado(usadoAberto.ficha, "intercaladas").length} × ${brl(
                    listaNumeroFichaUsado(usadoAberto.ficha, "intercaladas")[0] ?? 0,
                  )}`}
                />
              ) : null}
            </FormSection>
            <FormSection title="Despesas">
              <div className="grid gap-3 sm:grid-cols-2">
                {USADO_DESPESAS.map((item) => (
                  <DetailField
                    key={item.valor}
                    label={item.label.replace(" (R$)", "")}
                    value={rotuloDespesaUsado(
                      textoFichaUsado(usadoAberto.ficha, item.valor),
                      gratisFichaUsado(usadoAberto.ficha, item.gratis),
                    )}
                  />
                ))}
              </div>
            </FormSection>
            <FormSection title="Negociação">
              <div className="space-y-2">
                {(usadoAberto.negociacao?.movimentos ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma contraproposta registrada.</p>
                ) : (
                  (usadoAberto.negociacao?.movimentos ?? []).map((movimento) => (
                    <div key={movimento.id} className="flex justify-between gap-2 text-sm">
                      <span className="font-medium tabular-nums">{brl(movimento.valor)}</span>
                      <span className="text-muted-foreground">
                        {movimento.observacoes || movimento.origem}
                      </span>
                    </div>
                  ))
                )}
              </div>
              <form className="mt-4 grid gap-2 sm:grid-cols-2" onSubmit={(e) => void registrarContraproposta(e)}>
                <div className="space-y-1.5">
                  <Label>Contraproposta</Label>
                  <Input
                    inputMode="numeric"
                    placeholder="Valor"
                    value={contraForm.valor}
                    onChange={(e) =>
                      setContraForm((f) => ({ ...f, valor: maskMoneyInput(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Origem</Label>
                  <Select
                    value={contraForm.origem}
                    onValueChange={(origemMovimento) =>
                      setContraForm((f) => ({
                        ...f,
                        origem: origemMovimento as NegociacaoOrigem,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="corretor">Corretor</SelectItem>
                      <SelectItem value="interessado">Interessado</SelectItem>
                      <SelectItem value="proprietario">Proprietário</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={usadoSaving}>
                    Registrar contraproposta
                  </Button>
                </div>
              </form>
            </FormSection>
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir proposta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DespesaGratisField({
  id,
  label,
  hint,
  gratisLabel = "Grátis",
  value,
  gratis,
  onValue,
  onGratis,
}: {
  id: string;
  label: string;
  hint?: string;
  gratisLabel?: string;
  value: string;
  gratis: boolean;
  onValue: (value: string) => void;
  onGratis: (gratis: boolean) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onValue(maskMoneyInput(e.target.value))}
        placeholder="0,00"
      />
      {hint ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox
          checked={gratis}
          onCheckedChange={(checked) => onGratis(checked === true)}
        />
        {gratisLabel}
      </label>
    </div>
  );
}

function MoneyField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(maskMoneyInput(e.target.value))}
        placeholder="0,00"
      />
    </div>
  );
}

function ParcelasQtyValueEditor({
  id,
  title,
  value,
  onChange,
  allowExtras = false,
  children,
}: {
  id: string;
  title: string;
  value: ParcelasForm;
  onChange: (next: ParcelasForm) => void;
  allowExtras?: boolean;
  children?: ReactNode;
}) {
  const q = parseQuantidade(value.quantidade);
  const unit = moneyOrZero(value.valor);
  const subtotal = parcelasSubtotal(value);

  return (
    <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{title}</div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            Subtotal {brl(subtotal)}
            {q > 0 && unit > 0 ? ` · ${q} × ${brl(unit)}` : ""}
          </div>
        </div>
        {allowExtras ? (
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-8 w-8 shrink-0"
            aria-label={`Adicionar ${title.toLowerCase()}`}
            onClick={() =>
              onChange({
                ...value,
                extras: [...value.extras, { quantidade: "1", valor: "", data: "" }],
              })
            }
          >
            <Plus className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-qtd`}>Quantidade</Label>
          <Input
            id={`${id}-qtd`}
            inputMode="numeric"
            placeholder="0"
            value={value.quantidade}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
              onChange({ ...value, quantidade: digits });
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-valor`}>Valor (R$)</Label>
          <Input
            id={`${id}-valor`}
            inputMode="numeric"
            placeholder="0,00"
            value={value.valor}
            onChange={(e) =>
              onChange({
                ...value,
                valor: maskMoneyInput(e.target.value),
              })
            }
          />
        </div>
      </div>
      {allowExtras ? (
        <div className="mt-3 space-y-1.5">
          <Label htmlFor={`${id}-data`}>Data (opcional)</Label>
          <Input
            id={`${id}-data`}
            type="date"
            value={value.data}
            onChange={(e) => onChange({ ...value, data: e.target.value })}
          />
        </div>
      ) : null}
      {allowExtras && value.extras.length > 0 ? (
        <div className="mt-3 space-y-3">
          {value.extras.map((extra, index) => (
            <div key={`${id}-extra-${index}`} className="flex items-end gap-2">
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-extra-${index}-qtd`}>Quantidade</Label>
                  <Input
                    id={`${id}-extra-${index}-qtd`}
                    inputMode="numeric"
                    placeholder="0"
                    value={extra.quantidade}
                    onChange={(e) => {
                      const extras = value.extras.slice();
                      extras[index] = {
                        ...extra,
                        quantidade: e.target.value.replace(/\D/g, "").slice(0, 3),
                      };
                      onChange({ ...value, extras });
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-extra-${index}-valor`}>
                    Valor (R$)
                  </Label>
                  <Input
                    id={`${id}-extra-${index}-valor`}
                    inputMode="numeric"
                    placeholder="0,00"
                    value={extra.valor}
                    onChange={(e) => {
                      const extras = value.extras.slice();
                      extras[index] = {
                        ...extra,
                        valor: maskMoneyInput(e.target.value),
                      };
                      onChange({ ...value, extras });
                    }}
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor={`${id}-extra-${index}-data`}>
                    Data (opcional)
                  </Label>
                  <Input
                    id={`${id}-extra-${index}-data`}
                    type="date"
                    value={extra.data}
                    onChange={(e) => {
                      const extras = value.extras.slice();
                      extras[index] = { ...extra, data: e.target.value };
                      onChange({ ...value, extras });
                    }}
                  />
                </div>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-10 w-10 shrink-0"
                aria-label="Remover valor"
                onClick={() =>
                  onChange({
                    ...value,
                    extras: value.extras.filter((_, i) => i !== index),
                  })
                }
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
}

function ValoresVariaveisEditor({
  id,
  title,
  valores,
  datas,
  nomes = [],
  onChange,
}: {
  id: string;
  title: string;
  valores: string[];
  datas: string[];
  nomes?: string[];
  onChange: (valores: string[], datas: string[], nomes: string[]) => void;
}) {
  const total = sinaisNumeros(valores).reduce((sum, n) => sum + n, 0);
  const linhas = valores.length ? valores : [""];
  const datasLinha = linhas.map((_, index) => datas[index] ?? "");
  const nomesLinha = linhas.map((_, index) => nomes[index] ?? "");

  return (
    <div className="rounded-2xl border border-black/5 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_20px_rgba(15,23,42,0.05)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{title}</div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            Subtotal {brl(total)}
          </div>
        </div>
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="h-8 w-8 shrink-0"
          aria-label="Adicionar sinal"
          onClick={() =>
            onChange([...linhas, ""], [...datasLinha, ""], [...nomesLinha, ""])
          }
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid gap-2">
        {linhas.map((valor, index) => (
          <div key={`${id}-${index}`} className="flex items-center gap-2">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(7rem,0.8fr)_11.5rem]">
              <Input
                value={nomesLinha[index]}
                placeholder="Nome do sinal"
                aria-label="Nome do sinal"
                className="min-w-0"
                onChange={(e) => {
                  const next = nomesLinha.slice();
                  next[index] = e.target.value.slice(0, 80);
                  onChange(linhas, datasLinha, next);
                }}
              />
              <Input
                id={index === 0 ? `${id}-0` : undefined}
                inputMode="numeric"
                placeholder="0,00"
                value={valor}
                aria-label="Valor do sinal"
                className="min-w-0"
                onChange={(e) => {
                  const next = linhas.slice();
                  next[index] = maskMoneyInput(e.target.value);
                  onChange(next, datasLinha, nomesLinha);
                }}
              />
              <Input
                type="date"
                value={datasLinha[index]}
                aria-label="Data do sinal, opcional"
                className="w-full min-w-0 shrink-0 px-3 [&::-webkit-calendar-picker-indicator]:ml-1"
                onChange={(e) => {
                  const nextDatas = datasLinha.slice();
                  nextDatas[index] = e.target.value;
                  onChange(linhas, nextDatas, nomesLinha);
                }}
              />
            </div>
            {linhas.length > 1 ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-10 w-10 shrink-0"
                aria-label="Remover sinal"
                onClick={() =>
                  onChange(
                    linhas.filter((_, i) => i !== index),
                    datasLinha.filter((_, i) => i !== index),
                    nomesLinha.filter((_, i) => i !== index),
                  )
                }
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        ))}
      </div>
      {linhas.length > 1 ? (
        <p className="text-[11px] text-muted-foreground tabular-nums">
          Soma dos sinais {brl(total)}
        </p>
      ) : null}
    </div>
  );
}
