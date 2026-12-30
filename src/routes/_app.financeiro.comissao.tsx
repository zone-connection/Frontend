import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Building2,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  LayoutList,
  Loader2,
  MoreHorizontal,
  Pencil,
  Percent,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { HideFinanceValuesButton } from "@/components/hide-finance-values-button";
import { useHideFinanceiroValues } from "@/lib/financeiro-prefs";
import { useMostrarDatasPrevisao } from "@/lib/previsao-visibilidade";
import { TablePager } from "@/components/table-pager";
import { useTablePager } from "@/lib/use-table-pager";
import { PagePanel } from "@/components/page-panel";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { FinanceiroFiltrosBar } from "@/components/financeiro-filtros";
import { FILTRO_CAMPO } from "@/components/filtros-painel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DetailField,
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import {
  ComissaoLancamentoDialog,
  numberValue,
  relationName,
} from "@/components/comissao-lancamento-dialog";
import { ComissaoDocumentosFields } from "@/components/comissao-documentos-fields";
import { TreeChildLead, TreeParentLead } from "@/components/finance-tree";
import {
  isMockArvoreId,
  MOCK_COMISSOES_ARVORE,
  mocksArvoreAtivos,
  withMockComissoes,
} from "@/lib/financeiro-mock-arvore";
import {
  ComprovantesLista,
  GuardarComprovanteDialog,
} from "@/components/guardar-comprovante-dialog";
import {
  ComissaoCalendario,
  filterComissoesCalendario,
  type ComissaoVista,
} from "@/components/comissao-calendario";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ApiError } from "@/lib/api";
import { fetchDocumentacao } from "@/lib/documentacao-api";
import { uploadArquivo } from "@/lib/arquivos-api";
import { getSession } from "@/lib/auth";
import {
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
  TABLE_SHELL,
} from "@/lib/filter-bar";
import { cn } from "@/lib/utils";
import { canFinanceiroAction, isCorretorLike } from "@/lib/permissions";
import {
  deleteComissao,
  fetchComissoes,
  pagarObrigacaoComissao,
  lerNotaFiscalPdf,
  pagarParcelaComissao,
  saveNotaFiscal,
  updateComissao,
  type Comissao,
  type ComissaoStatus,
} from "@/lib/financeiro-api";
import {
  brl,
  formatDate,
  matchesPeriodoFiltro,
  statusBadgeClass,
  statusLabel,
  type PeriodoFiltro,
} from "@/lib/financeiro-mock";

export const Route = createFileRoute("/_app/financeiro/comissao")({
  head: () => ({ meta: [{ title: "Comissão — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): { id?: string } => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  component: Page,
});

const STATUS_OPTIONS: { value: ComissaoStatus; label: string }[] = [
  { value: "pendente", label: "Pendente" },
  { value: "liberada", label: "Liberada" },
  { value: "paga", label: "Paga" },
];

type ListaComissao = "lancadas" | "rascunhos";
type RecebimentoFiltro = "todos" | "nao_recebidas" | "recebidas";

const RECEBIMENTO_OPTIONS: { value: RecebimentoFiltro; label: string }[] = [
  { value: "todos", label: "Todas" },
  { value: "nao_recebidas", label: "Não recebidas" },
  { value: "recebidas", label: "Recebidas" },
];

function matchesRecebimento(status: ComissaoStatus, filtro: RecebimentoFiltro) {
  if (filtro === "recebidas") return status === "paga";
  if (filtro === "nao_recebidas") return status !== "paga";
  return true;
}

function todayIso() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parcelasDaComissao(item: Comissao) {
  return item.parcelas ?? [];
}

function comissaoParcelada(item: Comissao) {
  return (item.quantidadeParcelas ?? parcelasDaComissao(item).length) > 1;
}

function comissaoComMaisDeUmaParte(item: Comissao) {
  const corretores = new Set([
    ...(item.fatias ?? [])
      .filter((fatia) => fatia.papel !== "gerente")
      .map((fatia) => fatia.userId),
    ...(item.participantesVenda ?? [])
      .filter((participante) => participante.papel !== "gerente")
      .map((participante) => participante.userId),
  ]);
  const gerentes = new Set([
    ...(item.fatias ?? [])
      .filter((fatia) => fatia.papel === "gerente")
      .map((fatia) => fatia.userId),
    ...(item.participantesVenda ?? [])
      .filter((participante) => participante.papel === "gerente")
      .map((participante) => participante.userId),
  ]);
  return corretores.size > 1 || gerentes.size > 1;
}

function participantesDoPapel(item: Comissao, papel: "corretor" | "gerente") {
  return (item.participantesVenda ?? []).filter((participante) =>
    papel === "gerente"
      ? participante.papel === "gerente"
      : participante.papel !== "gerente",
  );
}

function fatiasDoPapel(item: Comissao, papel: "corretor" | "gerente") {
  const fatias = (item.fatias ?? []).filter((fatia) =>
    papel === "gerente" ? fatia.papel === "gerente" : fatia.papel !== "gerente",
  );
  const daVenda = participantesDoPapel(item, papel);
  const fatiasCobremVenda =
    daVenda.length > 0 &&
    daVenda.every((participante) =>
      fatias.some((fatia) => fatia.userId === participante.userId),
    );
  if (fatias.length > 0 && (daVenda.length === 0 || fatiasCobremVenda)) {
    return fatias;
  }
  if (daVenda.length === 0) return fatias;
  const totalPercentual =
    papel === "gerente"
      ? numberValue(item.percentualGerente)
      : numberValue(item.percentualCorretor);
  const totalValor =
    papel === "gerente"
      ? numberValue(item.valorGerente)
      : numberValue(item.valorCorretor);
  const peso = daVenda.reduce(
    (total, participante) => total + Number(participante.percentualVgv || 0),
    0,
  );
  const partes = daVenda.map((participante) =>
    peso > 0
      ? Number(participante.percentualVgv || 0) / peso
      : 1 / daVenda.length,
  );
  const percentuais = partes.map(
    (parte) => Math.round(totalPercentual * parte * 100) / 100,
  );
  const valores = partes.map(
    (parte) => Math.round(totalValor * parte * 100) / 100,
  );
  const ultimo = daVenda.length - 1;
  percentuais[ultimo] =
    Math.round(
      (totalPercentual -
        percentuais.slice(0, -1).reduce((soma, valor) => soma + valor, 0)) *
        100,
    ) / 100;
  valores[ultimo] =
    Math.round(
      (totalValor - valores.slice(0, -1).reduce((soma, valor) => soma + valor, 0)) *
        100,
    ) / 100;
  return daVenda.map((participante, index) => ({
    userId: participante.userId,
    papel,
    percentual: percentuais[index] ?? 0,
    valor: valores[index] ?? 0,
    nome: participante.nome,
  }));
}

function nomesCorretoresDaComissao(item: Comissao) {
  const nomes = [
    ...new Set(
      fatiasDoPapel(item, "corretor")
        .map((fatia) => fatia.nome.trim())
        .filter(Boolean),
    ),
  ];
  return nomes.length > 0 ? nomes.join(", ") : relationName(item.corretor);
}

function nomesGerentesDaComissao(item: Comissao) {
  const nomes = [
    ...new Set(
      fatiasDoPapel(item, "gerente")
        .map((fatia) => fatia.nome.trim())
        .filter(Boolean),
    ),
  ];
  return nomes.length > 0 ? nomes.join(", ") : relationName(item.gerente);
}

const COMISSAO_PARCELADA_ROW =
  "bg-amber-500/[0.12] hover:bg-amber-500/[0.18] dark:bg-amber-400/[0.12] dark:hover:bg-amber-400/[0.18]";
const COMISSAO_PARCELADA_FILHA =
  "bg-amber-500/[0.06] hover:bg-amber-500/[0.12] dark:bg-amber-400/[0.08] dark:hover:bg-amber-400/[0.14]";
const COMISSAO_COMPARTILHADA_ROW =
  "bg-violet-500/[0.10] hover:bg-violet-500/[0.16] dark:bg-violet-400/[0.12] dark:hover:bg-violet-400/[0.18]";
const COMISSAO_COMPARTILHADA_FILHA =
  "bg-violet-500/[0.05] hover:bg-violet-500/[0.10] dark:bg-violet-400/[0.07] dark:hover:bg-violet-400/[0.12]";

function resumoParcelas(item: Comissao) {
  const parcelas = parcelasDaComissao(item);
  const pagas = parcelas.filter((parcela) => parcela.status === "paga").length;
  const proxima =
    parcelas.find((parcela) => parcela.status !== "paga") ?? parcelas[0];
  return {
    n: parcelas.length,
    pagas,
    vencimento:
      proxima?.semPrevisao || !proxima?.vencimento
        ? null
        : (proxima.vencimento ?? item.dataPrevistaRecebimento ?? null),
  };
}

function parcelaPodePagar(item: Comissao, status?: string) {
  return String(item.status) !== "rascunho" && status !== "paga";
}

function dinheiro(value: number) {
  return Math.round(value * 100) / 100;
}

function percentualParcela(
  parcela: NonNullable<Comissao["parcelas"]>[number],
  proprio: number | undefined,
  padrao: number | undefined,
) {
  return numberValue(parcela.percentualImobiliaria) > 0
    ? numberValue(proprio)
    : numberValue(padrao);
}

function rateioDaParcela(
  comissao: Comissao,
  parcela: NonNullable<Comissao["parcelas"]>[number],
) {
  const percentualIss = percentualParcela(
    parcela,
    parcela.percentualIss,
    comissao.percentualIss,
  );
  const percentualTributos = percentualParcela(
    parcela,
    parcela.percentualTributos,
    comissao.percentualTributos,
  );
  const percentualCorretor = percentualParcela(
    parcela,
    parcela.percentualCorretor,
    comissao.percentualCorretor,
  );
  const percentualGerente = percentualParcela(
    parcela,
    parcela.percentualGerente,
    comissao.percentualGerente,
  );
  const percentualCaixa = percentualParcela(
    parcela,
    parcela.percentualCaixa,
    comissao.percentualCaixa,
  );
  const percentualSocios = percentualParcela(
    parcela,
    parcela.percentualSocios,
    comissao.percentualSocios,
  );
  const bruta = dinheiro(numberValue(parcela.valor));
  const iss = dinheiro((bruta * percentualIss) / 100);
  const aposIss = dinheiro(bruta - iss);
  const tributos = dinheiro((aposIss * percentualTributos) / 100);
  const liquida = dinheiro(aposIss - tributos);
  const corretor = dinheiro((liquida * percentualCorretor) / 100);
  const gerente = dinheiro((liquida * percentualGerente) / 100);
  const caixaSalvo = numberValue(parcela.valorCaixa);
  const sociosSalvo = numberValue(parcela.valorSocios);
  const caixa =
    caixaSalvo > 0 || sociosSalvo > 0
      ? dinheiro(caixaSalvo)
      : dinheiro((liquida * percentualCaixa) / 100);
  const socios =
    caixaSalvo > 0 || sociosSalvo > 0
      ? dinheiro(sociosSalvo)
      : dinheiro(liquida - corretor - gerente - caixa);
  return {
    bruta,
    iss,
    tributos,
    liquida,
    corretor,
    gerente,
    caixa,
    socios,
    percentualIss,
    percentualTributos,
    percentualCorretor,
    percentualGerente,
    percentualCaixa,
    percentualSocios,
  };
}

function DiscriminadoPagamento({
  comissao,
  parcela,
  construtora,
  hideValues,
  isSolo,
  isCorretorViewer,
  role,
}: {
  comissao: Comissao;
  parcela?: NonNullable<Comissao["parcelas"]>[number];
  construtora?: string;
  hideValues: boolean;
  isSolo: boolean;
  isCorretorViewer: boolean;
  role?: string;
}) {
  const rateio = parcela
    ? rateioDaParcela(comissao, parcela)
    : {
        bruta: dinheiro(numberValue(comissao.comissaoBruta)),
        iss: dinheiro(numberValue(comissao.valorIss)),
        tributos: dinheiro(numberValue(comissao.valorTributos)),
        liquida: dinheiro(numberValue(comissao.comissaoLiquida)),
        corretor: dinheiro(numberValue(comissao.valorCorretor)),
        gerente: dinheiro(numberValue(comissao.valorGerente)),
        caixa: dinheiro(numberValue(comissao.valorCaixa)),
        socios: dinheiro(numberValue(comissao.valorSocios)),
        percentualIss: numberValue(comissao.percentualIss),
        percentualTributos: numberValue(comissao.percentualTributos),
        percentualCorretor: numberValue(comissao.percentualCorretor),
        percentualGerente: numberValue(comissao.percentualGerente),
        percentualCaixa: numberValue(comissao.percentualCaixa),
        percentualSocios: numberValue(comissao.percentualSocios),
      };
  const valor = (amount: number) => (
    <span className={cn(hideValues && "select-none blur-[8px]")}>
      {brl(amount)}
    </span>
  );
  const linha = (label: string, percentual: number, amount: number) => (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">
          {percentual.toLocaleString("pt-BR")}%
        </p>
      </div>
      <p className="text-base font-semibold tabular-nums">{valor(amount)}</p>
    </div>
  );
  const nomeConstrutora =
    construtora?.trim() ||
    comissao.construtora?.trim() ||
    comissao.notaFiscal?.construtora?.trim() ||
    "—";

  return (
    <>
      <FormSection title="Venda">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label="Cliente" value={relationName(comissao.cliente)} />
          <DetailField
            label="Corretor"
            value={relationName(comissao.corretor)}
          />
          {!isSolo ? (
            <DetailField
              label="Gerente"
              value={relationName(comissao.gerente)}
            />
          ) : null}
          <DetailField label="Equipe" value={relationName(comissao.equipe)} />
          <DetailField
            label="Empreendimento"
            value={relationName(comissao.empreendimento)}
          />
          <DetailField label="Construtora" value={nomeConstrutora} />
          <DetailField
            label="Data da venda"
            value={comissao.dataVenda ? formatDate(comissao.dataVenda) : "—"}
          />
          <DetailField
            label="VGV"
            value={
              <span className={cn(hideValues && "select-none blur-[8px]")}>
                {brl(numberValue(comissao.vgv))}
              </span>
            }
          />
          {!isCorretorViewer ? (
            <DetailField
              label={isSolo ? "Comissão" : "Imobiliária"}
              value={`${numberValue(
                parcela && numberValue(parcela.percentualImobiliaria) > 0
                  ? parcela.percentualImobiliaria
                  : comissao.percentualImobiliaria,
              ).toLocaleString("pt-BR")}%`}
            />
          ) : null}
        </div>
      </FormSection>
      <FormSection title={parcela ? "Discriminado da parcela" : "Discriminado"}>
        <div className="mb-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {parcela ? "Parcela" : "Comissão"}
            </p>
            <p className="mt-1 text-lg font-semibold">
              {parcela
                ? `${parcela.numero}${
                    numberValue(parcela.percentual) > 0
                      ? ` · ${numberValue(parcela.percentual).toLocaleString("pt-BR")}%`
                      : ""
                  }`
                : "Inteira"}
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground">Comissão bruta</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {valor(rateio.bruta)}
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground">Comissão líquida</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {valor(rateio.liquida)}
            </p>
          </div>
        </div>
        {isCorretorViewer ? (
          linha(
            isSolo ? "Uso pessoal" : "Corretor",
            rateio.percentualCorretor,
            rateio.corretor,
          )
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {linha("ISS", rateio.percentualIss, rateio.iss)}
            {linha("Tributos", rateio.percentualTributos, rateio.tributos)}
            {linha(
              isSolo ? "Uso pessoal" : "Corretor",
              rateio.percentualCorretor,
              rateio.corretor,
            )}
            {!isSolo
              ? linha("Gerente", rateio.percentualGerente, rateio.gerente)
              : null}
            {role !== "gerente" ? (
              <>
                {linha(
                  isSolo ? "Caixa" : "Caixa da imobiliária",
                  rateio.percentualCaixa,
                  rateio.caixa,
                )}
                {!isSolo
                  ? linha("Sócios", rateio.percentualSocios, rateio.socios)
                  : null}
              </>
            ) : null}
          </div>
        )}
      </FormSection>
    </>
  );
}

function nomeRelacao(
  value:
    Comissao["cliente"] | Comissao["corretor"] | Comissao["empreendimento"],
) {
  const text = relationName(value, "");
  return text === "—" ? "" : text;
}

async function anexarDocumentosDaComissao(
  comissao: Comissao,
  input: {
    notaNumero: string;
    notaArquivo: File | null;
    comprovante: File | null;
    notaFiscal?: Comissao["notaFiscal"];
  },
) {
  let atualizada = comissao;
  const notaAtual = input.notaFiscal ?? comissao.notaFiscal;
  if (input.notaArquivo) {
    const numero = input.notaNumero.trim() || notaAtual?.numero || "";
    if (!numero) {
      throw new Error("Informe o número da NF para anexar o arquivo.");
    }
    const salva = await saveNotaFiscal(
      {
        numero,
        cliente: nomeRelacao(comissao.cliente),
        vgv: numberValue(comissao.vgv),
        corretor: nomeRelacao(comissao.corretor),
        construtora: notaAtual?.construtora ?? "",
        empreendimento: nomeRelacao(comissao.empreendimento),
        torreBloco: notaAtual?.torreBloco ?? "",
        file: input.notaArquivo,
      },
      notaAtual?.id,
    );
    atualizada = {
      ...(await updateComissao(comissao.id, { notaFiscalId: salva.id })),
      notaFiscal: salva,
      notaFiscalId: salva.id,
    };
  }
  if (input.comprovante) {
    await uploadArquivo({
      file: input.comprovante,
      entityType: "financeiro_comissao",
      entityId: comissao.id,
      nome: input.comprovante.name.replace(/\.[^.]+$/, "") || "Comprovante",
      categoria: "outro",
      tagIds: [],
    });
  }
  return atualizada;
}

const PAGAMENTO_LABEL: Record<string, string> = {
  corretor: "Corretor",
  gerente: "Gerente",
  iss: "ISS",
  tributos: "Tributos",
  premiacao_corretor: "Premiação corretor",
  premiacao_imposto: "Premiação imposto",
  premiacao_gerente: "Premiação gerente",
};

const RECEBER_BTN =
  "h-9 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 text-sm text-emerald-700 shadow-none hover:bg-emerald-500/20 hover:text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/20 dark:hover:text-emerald-200";

const COMISSAO_TABLE =
  "text-sm leading-snug [&_th]:h-10 [&_th]:whitespace-nowrap [&_th]:bg-[var(--logo-wash)] [&_th]:px-4 [&_th]:py-2 [&_th]:text-left [&_th]:text-[13px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted-foreground [&_td]:px-4 [&_td]:py-2.5 [&_td]:text-left [&_td]:align-middle [&_td]:text-sm";

const COMISSAO_TH = "h-10 text-[13px]";

function Page() {
  const { id: comissaoIdFromUrl } = Route.useSearch();
  const navigate = useNavigate();
  const session = getSession();
  const isSolo = session?.tenant?.plano === "solo";
  const role = session?.role;
  const veVendasGerais =
    isCorretorLike(role) && session?.permissions?.modules?.financeiro === true;
  const isFinanceTeam =
    role === "admin" ||
    role === "super_admin" ||
    role === "financeiro" ||
    veVendasGerais;
  const isCorretorViewer = isCorretorLike(role) && !veVendasGerais;
  const preferCalendar = isCorretorViewer || role === "gerente";
  const [vista, setVista] = useState<ComissaoVista>(
    preferCalendar ? "calendario" : "tabela",
  );
  const [hideValues] = useHideFinanceiroValues();
  const mostrarPrevisao = useMostrarDatasPrevisao();
  const canCreateFin = isFinanceTeam && canFinanceiroAction(session, "create");
  const canEditFin = isFinanceTeam && canFinanceiroAction(session, "edit");
  const canDeleteFin = isFinanceTeam && canFinanceiroAction(session, "delete");
  const commissionValue = useCallback(
    (item: Comissao) =>
      isCorretorLike(role)
        ? item.valorCorretor
        : role === "gerente"
          ? item.valorGerente
          : item.comissaoBruta,
    [role],
  );
  const commissionValueLabel = isFinanceTeam
    ? "Total bruto"
    : "Total a receber";
  const commissionColumnLabel = isFinanceTeam ? "Bruta" : "Sua comissão";
  const [items, setItems] = useState<Comissao[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // Padrão "tudo": vendas de meses anteriores (jun/jul) não somem no filtro.
  const [periodo, setPeriodo] = useState<PeriodoFiltro>("tudo");
  const [lista, setLista] = useState<ListaComissao>("lancadas");
  const [recebimento, setRecebimento] = useState<RecebimentoFiltro>("todos");
  const [equipe, setEquipe] = useState("todos");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Comissao | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [detail, setDetail] = useState<Comissao | null>(null);
  const [parcelaDetalhe, setParcelaDetalhe] = useState<{
    comissao: Comissao;
    parcela: NonNullable<Comissao["parcelas"]>[number];
  } | null>(null);
  const [comprovanteAlvo, setComprovanteAlvo] = useState<{
    entityType: "financeiro_comissao";
    entityId: string;
    descricao: string;
  } | null>(null);
  const [expandedComissoes, setExpandedComissoes] = useState<Set<string>>(
    () =>
      mocksArvoreAtivos()
        ? new Set(MOCK_COMISSOES_ARVORE.map((item) => item.id))
        : new Set(),
  );
  const [pagarAlvo, setPagarAlvo] = useState<{
    comissao: Comissao;
    parcela: NonNullable<Comissao["parcelas"]>[number];
    numero: number;
    valor: number;
    vencimento?: string | null;
  } | null>(null);
  const [pagarData, setPagarData] = useState(todayIso());
  const [pagando, setPagando] = useState(false);
  const [pagamentoAlvo, setPagamentoAlvo] = useState<{
    comissao: Comissao;
    papel: string;
    valor: number;
  } | null>(null);
  const [pagamentoData, setPagamentoData] = useState(todayIso());
  const [construtoraPagamento, setConstrutoraPagamento] = useState("");
  const [docNotaNumero, setDocNotaNumero] = useState("");
  const [docNotaArquivo, setDocNotaArquivo] = useState<File | null>(null);
  const [docComprovante, setDocComprovante] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(withMockComissoes(await fetchComissoes()));
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar as comissões.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!comissaoIdFromUrl || items.length === 0) return;
    const found = items.find((item) => item.id === comissaoIdFromUrl);
    if (found) setDetail(found);
  }, [comissaoIdFromUrl, items]);

  function closeDetail() {
    setDetail(null);
    if (comissaoIdFromUrl) {
      void navigate({ to: "/financeiro/comissao", search: {}, replace: true });
    }
  }

  const editingItem = useMemo(
    () => items.find((item) => item.id === editingId) ?? null,
    [items, editingId],
  );

  const equipeOptions = useMemo(() => {
    const names = new Set(
      items
        .map((item) => relationName(item.equipe, ""))
        .filter((name) => name.length > 0),
    );
    return [
      { value: "todos", label: "Todas as equipes" },
      ...[...names].sort().map((name) => ({ value: name, label: name })),
    ];
  }, [items]);

  const rascunhosCount = useMemo(
    () => items.filter((item) => item.status === "rascunho").length,
    [items],
  );
  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (lista === "rascunhos") {
        if (item.status !== "rascunho") return false;
      } else if (item.status === "rascunho") {
        return false;
      }
      if (!matchesRecebimento(item.status, recebimento)) return false;
      if (equipe !== "todos" && relationName(item.equipe) !== equipe)
        return false;
      // Mês atual considera data da venda OU data do lançamento da comissão.
      const inPeriodo =
        matchesPeriodoFiltro(item.dataVenda, periodo) ||
        matchesPeriodoFiltro(item.createdAt, periodo) ||
        Boolean(
          item.dataPrevistaRecebimento &&
          matchesPeriodoFiltro(item.dataPrevistaRecebimento, periodo),
        );
      if (!inPeriodo) return false;
      if (!query) return true;
      return [
        item.corretor,
        item.cliente,
        item.empreendimento,
        item.equipe,
        item.observacao ?? "",
      ]
        .map((value) => relationName(value, "").toLowerCase())
        .some((value) => value.includes(query));
    });
  }, [items, search, periodo, recebimento, equipe, lista]);
  const calendarRows = useMemo(
    () =>
      filterComissoesCalendario(items, {
        search,
        recebimento,
        equipe,
      }),
    [items, search, recebimento, equipe],
  );
  const pager = useTablePager(
    rows,
    `${search}|${periodo}|${recebimento}|${equipe}|${lista}`,
  );

  const kpis = useMemo(() => {
    const source = vista === "calendario" ? calendarRows : rows;
    const sum = (state?: ComissaoStatus) =>
      source
        .filter((item) => !state || item.status === state)
        .reduce((total, item) => total + numberValue(commissionValue(item)), 0);
    const caixaDe = (item: Comissao) => numberValue(item.valorCaixa);
    return {
      total: sum(),
      pending: sum("pendente"),
      released: sum("liberada"),
      paid: sum("paga"),
      caixa: source.reduce((total, item) => total + caixaDe(item), 0),
      caixaPago: source
        .filter((item) => item.status === "paga")
        .reduce((total, item) => total + caixaDe(item), 0),
      semPrevisao: source
        .filter(
          (item) =>
            (!item.dataPrevistaRecebimento ||
              Boolean(item.parcelas?.some((parcela) => parcela.semPrevisao))) &&
            item.status !== "paga",
        )
        .reduce((total, item) => total + numberValue(commissionValue(item)), 0),
      vgv: source.reduce((total, item) => total + numberValue(item.vgv), 0),
    };
  }, [rows, calendarRows, vista, commissionValue]);

  function openCreate() {
    setMode("create");
    setEditingId(null);
    setDialogOpen(true);
  }

  function openEdit(item: Comissao) {
    if (isMockArvoreId(item.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
      return;
    }
    setMode("edit");
    setEditingId(item.id);
    setDialogOpen(true);
  }

  function upsert(item: Comissao) {
    setItems((current) => [
      item,
      ...current.filter((existing) => existing.id !== item.id),
    ]);
  }

  async function handleStatus(item: Comissao, nextStatus: ComissaoStatus) {
    if (isMockArvoreId(item.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
      return;
    }
    try {
      upsert(await updateComissao(item.id, { status: nextStatus }));
      toast.success(
        nextStatus === "paga"
          ? "Recebimento da comissão registrado no fluxo de caixa."
          : `Status alterado para ${statusLabel(nextStatus)}.`,
      );
      if (nextStatus === "paga" && item.status !== "paga") {
        setComprovanteAlvo({
          entityType: "financeiro_comissao",
          entityId: item.id,
          descricao: relationName(item.cliente),
        });
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível alterar o status.",
      );
    }
  }

  function toggleComissao(id: string) {
    setExpandedComissoes((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openPagarParcela(
    comissao: Comissao,
    parcela: NonNullable<Comissao["parcelas"]>[number],
  ) {
    if (isMockArvoreId(comissao.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
    }
    setPagarAlvo({
      comissao,
      parcela,
      numero: parcela.numero,
      valor: numberValue(parcela.valor),
      vencimento: parcela.vencimento,
    });
    setPagarData(todayIso());
    setDocNotaNumero(comissao.notaFiscal?.numero ?? "");
    setDocNotaArquivo(null);
    setDocComprovante(null);
    setConstrutoraPagamento(
      comissao.construtora?.trim() || comissao.notaFiscal?.construtora?.trim() || "",
    );
    if (
      !comissao.construtora?.trim() &&
      !comissao.notaFiscal?.construtora?.trim() &&
      comissao.documentacaoId
    ) {
      void fetchDocumentacao(comissao.documentacaoId)
        .then((ficha) => {
          setConstrutoraPagamento(ficha.construtora?.nome?.trim() || "");
        })
        .catch(() => undefined);
    }
  }

  async function preencherNumeroDaNota(file: File | null) {
    setDocNotaArquivo(file);
    if (!file || docNotaNumero.trim()) return;
    if (file.type !== "application/pdf") return;
    try {
      const leitura = await lerNotaFiscalPdf(file);
      if (leitura.numero) setDocNotaNumero(leitura.numero);
    } catch {
      // O número continua editável se a leitura do PDF falhar.
    }
  }

  async function handlePagarParcela() {
    if (!pagarAlvo) return;
    if (isMockArvoreId(pagarAlvo.comissao.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
      return;
    }
    if (
      docNotaArquivo &&
      !docNotaNumero.trim() &&
      !pagarAlvo.comissao.notaFiscal?.numero
    ) {
      toast.error("Informe o número da NF para anexar o arquivo.");
      return;
    }
    setPagando(true);
    try {
      const recebida = await pagarParcelaComissao(
        pagarAlvo.comissao.id,
        pagarAlvo.numero,
        { dataPagamento: pagarData },
      );
      let atualizada = {
        ...recebida,
        notaFiscal: pagarAlvo.comissao.notaFiscal,
        notaFiscalId: pagarAlvo.comissao.notaFiscalId,
      };
      try {
        atualizada = await anexarDocumentosDaComissao(atualizada, {
          notaNumero: docNotaNumero,
          notaArquivo: docNotaArquivo,
          comprovante: docComprovante,
          notaFiscal: pagarAlvo.comissao.notaFiscal,
        });
      } catch (err) {
        toast.error(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : "O recebimento foi registrado, mas os documentos não foram anexados.",
        );
      }
      upsert(atualizada);
      if (detail?.id === atualizada.id) setDetail(atualizada);
      setPagarAlvo(null);
      toast.success(`Parcela ${pagarAlvo.numero} recebida.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível receber a parcela.",
      );
    } finally {
      setPagando(false);
    }
  }

  async function handlePagarObrigacao() {
    if (!pagamentoAlvo) return;
    if (isMockArvoreId(pagamentoAlvo.comissao.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
      return;
    }
    if (
      docNotaArquivo &&
      !docNotaNumero.trim() &&
      !pagamentoAlvo.comissao.notaFiscal?.numero
    ) {
      toast.error("Informe o número da NF para anexar o arquivo.");
      return;
    }
    setPagando(true);
    try {
      const paga = await pagarObrigacaoComissao(
        pagamentoAlvo.comissao.id,
        pagamentoAlvo.papel,
        { dataPagamento: pagamentoData },
      );
      let atualizada = {
        ...paga,
        notaFiscal: pagamentoAlvo.comissao.notaFiscal,
        notaFiscalId: pagamentoAlvo.comissao.notaFiscalId,
      };
      try {
        atualizada = await anexarDocumentosDaComissao(atualizada, {
          notaNumero: docNotaNumero,
          notaArquivo: docNotaArquivo,
          comprovante: docComprovante,
          notaFiscal: pagamentoAlvo.comissao.notaFiscal,
        });
      } catch (err) {
        toast.error(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : "O pagamento foi registrado, mas os documentos não foram anexados.",
        );
      }
      upsert(atualizada);
      if (detail?.id === atualizada.id) setDetail(atualizada);
      setPagamentoAlvo(null);
      toast.success(
        `${PAGAMENTO_LABEL[pagamentoAlvo.papel] ?? "Pagamento"} registrado.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível registrar o pagamento.",
      );
    } finally {
      setPagando(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    if (isMockArvoreId(deleteTarget.id)) {
      toast.message("Comissão mock só para visualizar a árvore.");
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await deleteComissao(deleteTarget.id);
      setItems((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      toast.success("Comissão excluída.");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir a comissão.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const hasActive = Boolean(
    search ||
    periodo !== "tudo" ||
    recebimento !== "todos" ||
    equipe !== "todos" ||
    lista === "rascunhos",
  );

  return (
    <div>
      <PageHeader
        title="Comissão"
        description={
          isFinanceTeam
            ? "Gestão das comissões por venda. Comissões parceladas abrem em árvore: a venda fica acima e cada parcela aparece abaixo."
            : "Calendário das comissões no dia previsto de recebimento. Troque para a tabela se quiser a lista."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <HideFinanceValuesButton />
            {canCreateFin ? (
              <Button type="button" onClick={openCreate}>
                <Plus className="mr-1 size-4" />
                Lançar comissão
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          className={FILTER_VISTA_WRAP}
          role="group"
          aria-label="Tipo de visualização"
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              FILTER_VISTA_BTN,
              vista === "calendario" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("calendario")}
          >
            <CalendarDays className="mr-1.5 h-4 w-4" />
            Calendário
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              FILTER_VISTA_BTN,
              vista === "tabela" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("tabela")}
          >
            <LayoutList className="mr-1.5 h-4 w-4" />
            Lista
          </Button>
        </div>
      </div>

      {lista === "lancadas" ? (
        <PagePanel
          inset="muted"
          className="mb-4"
          title="Pipeline de comissões"
          description="Valores no recorte filtrado."
        >
          <section
            className={cn(
              "grid grid-cols-2 gap-3",
              isFinanceTeam ? "xl:grid-cols-6" : "xl:grid-cols-5",
            )}
          >
            <FinanceKpiCard
              label={
                recebimento === "nao_recebidas"
                  ? "Não recebidas"
                  : recebimento === "recebidas"
                    ? "Recebidas"
                    : commissionValueLabel
              }
              value={
                recebimento === "recebidas"
                  ? kpis.paid
                  : recebimento === "nao_recebidas" || !isFinanceTeam
                    ? kpis.pending + kpis.released
                    : kpis.total
              }
              icon={Percent}
              variant="dash"
              tone="emerald"
              blurValue={hideValues}
            />
            <FinanceKpiCard
              label="Pendentes"
              value={kpis.pending}
              icon={Clock3}
              variant="dash"
              tone="blue"
              blurValue={hideValues}
            />
            <FinanceKpiCard
              label="Liberadas"
              value={kpis.released}
              icon={Banknote}
              variant="dash"
              tone="violet"
              blurValue={hideValues}
            />
            <FinanceKpiCard
              label="Pagas"
              value={kpis.paid}
              icon={CheckCircle2}
              variant="dash"
              tone="teal"
              blurValue={hideValues}
            />
            <FinanceKpiCard
              label="Comissão sem previsão"
              value={kpis.semPrevisao}
              icon={CalendarX}
              variant="dash"
              tone="red"
              blurValue={hideValues}
            />
            {isFinanceTeam ? (
              <FinanceKpiCard
                label="Caixa da imobiliária"
                value={kpis.caixa}
                icon={Building2}
                variant="dash"
                tone="orange"
                blurValue={hideValues}
                suffix={
                  hideValues ? undefined : `${brl(kpis.caixaPago)} já recebido`
                }
              />
            ) : null}
          </section>
        </PagePanel>
      ) : null}

      <FinanceiroFiltrosBar
        kicker="Comissão"
        resultCount={rows.length}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar corretor, cliente, empreendimento…"
        periodo={periodo}
        onPeriodoChange={setPeriodo}
        extra={
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Lista</Label>
              <div
                className="inline-flex rounded-full border bg-muted/40 p-1"
                role="group"
                aria-label="Comissões lançadas ou rascunhos"
              >
                <button
                  type="button"
                  onClick={() => setLista("lancadas")}
                  aria-pressed={lista === "lancadas"}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    lista === "lancadas"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Lançadas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLista("rascunhos");
                    setVista("tabela");
                  }}
                  aria-pressed={lista === "rascunhos"}
                  className={cn(
                    "inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    lista === "rascunhos"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <FileText className="mr-1.5 size-3.5" />
                  Rascunhos
                  {rascunhosCount > 0 ? (
                    <span className="ml-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#079ED4] px-1.5 text-[11px] font-semibold text-white">
                      {rascunhosCount}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>
            {lista === "lancadas" ? (
              <div className="space-y-1.5">
                <Label>Recebimento</Label>
                <div
                  className="inline-flex rounded-full border bg-muted/40 p-1"
                  role="group"
                  aria-label="Separar comissões recebidas e não recebidas"
                >
                  {RECEBIMENTO_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setRecebimento(option.value)}
                      aria-pressed={recebimento === option.value}
                      className={cn(
                        "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                        recebimento === option.value
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>Equipe</Label>
              <Select value={equipe} onValueChange={setEquipe}>
                <SelectTrigger className={FILTRO_CAMPO}>
                  <SelectValue placeholder="Equipe" />
                </SelectTrigger>
                <SelectContent>
                  {equipeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        }
        hasActive={hasActive}
        onClear={() => {
          setSearch("");
          setPeriodo("tudo");
          setRecebimento("todos");
          setEquipe("todos");
          setLista("lancadas");
        }}
      />

      {vista === "calendario" && lista === "lancadas" && mostrarPrevisao ? (
        loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ComissaoCalendario
            items={calendarRows}
            amountOf={(item) => numberValue(commissionValue(item))}
            hideValues={hideValues}
            onOpen={setDetail}
          />
        )
      ) : (
        <div className={TABLE_SHELL}>
          {pager.pageItems.some(
            (item) => comissaoParcelada(item) || comissaoComMaisDeUmaParte(item),
          ) ? (
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 text-[11px] font-semibold">
              {pager.pageItems.some((item) => comissaoParcelada(item)) ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-500/15 px-2 py-0.5 text-amber-900">
                  Parcelada
                </span>
              ) : null}
              {pager.pageItems.some((item) => comissaoComMaisDeUmaParte(item)) ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/70 bg-violet-500/15 px-2 py-0.5 text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/15 dark:text-violet-200">
                  Mais de uma parte
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="overflow-x-auto overflow-y-hidden">
            <Table className={COMISSAO_TABLE}>
              <TableHeader>
                <TableRow>
                  <TableHead className={COMISSAO_TH}>Corretor</TableHead>
                  <TableHead className={COMISSAO_TH}>Equipe</TableHead>
                  <TableHead className={COMISSAO_TH}>Empreendimento</TableHead>
                  <TableHead className={COMISSAO_TH}>Venda</TableHead>
                  {mostrarPrevisao ? (
                    <TableHead className={COMISSAO_TH}>Prev. receb.</TableHead>
                  ) : null}
                  <TableHead className={cn(COMISSAO_TH, "text-right")}>
                    VGV
                  </TableHead>
                  <TableHead className={cn(COMISSAO_TH, "text-right")}>
                    {commissionColumnLabel}
                  </TableHead>
                  <TableHead className={COMISSAO_TH}>Status</TableHead>
                  <TableHead className={cn(COMISSAO_TH, "text-right")}>
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-10 text-center">
                      <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                      <span className="mt-2 block text-sm text-muted-foreground">
                        Carregando comissões…
                      </span>
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-8 text-center">
                      {items.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            Há {items.length} comissão(ões), mas nenhuma neste
                            filtro.
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setPeriodo("tudo");
                              setRecebimento("todos");
                              setEquipe("todos");
                              setSearch("");
                              setLista("lancadas");
                            }}
                          >
                            Ver todas as comissões
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {lista === "rascunhos"
                            ? "Nenhum rascunho salvo."
                            : "Nenhuma comissão lançada ainda."}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  pager.pageItems.map((item) => {
                    const parcelada = comissaoParcelada(item);
                    const compartilhada = comissaoComMaisDeUmaParte(item);
                    const expanded = expandedComissoes.has(item.id);
                    const resumo = resumoParcelas(item);
                    const corretores = compartilhada
                      ? nomesCorretoresDaComissao(item)
                      : relationName(item.corretor);
                    return (
                      <Fragment key={item.id}>
                        <TableRow
                          className={cn(
                            "cursor-pointer",
                            compartilhada
                              ? COMISSAO_COMPARTILHADA_ROW
                              : parcelada && COMISSAO_PARCELADA_ROW,
                          )}
                          title={
                            compartilhada
                              ? "Comissão de venda com mais de uma parte"
                              : undefined
                          }
                          onClick={() => setDetail(item)}
                        >
                          <TableCell className="py-2 font-medium">
                            {parcelada ? (
                              <TreeParentLead
                                expanded={expanded}
                                onToggle={() => toggleComissao(item.id)}
                              >
                                <div className="flex min-w-0 items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="border-amber-300/80 bg-amber-500/15 text-xs font-semibold text-amber-900 dark:border-amber-300/30 dark:bg-amber-400/15 dark:text-amber-100"
                                  >
                                    {resumo.n} parcelas
                                  </Badge>
                                  <span className="truncate">
                                    {corretores}
                                  </span>
                                </div>
                              </TreeParentLead>
                            ) : (
                              corretores
                            )}
                          </TableCell>
                          <TableCell className="py-2">
                            {relationName(item.equipe)}
                          </TableCell>
                          <TableCell className="py-2">
                            {relationName(item.empreendimento)}
                          </TableCell>
                          <TableCell className="py-2 whitespace-nowrap tabular-nums">
                            {formatDate(item.dataVenda)}
                          </TableCell>
                          {mostrarPrevisao ? (
                            <TableCell className="py-2 whitespace-nowrap tabular-nums">
                              {parcelada
                                ? resumo.vencimento
                                  ? formatDate(resumo.vencimento)
                                  : "Sem previsão"
                                : item.dataPrevistaRecebimento
                                  ? formatDate(item.dataPrevistaRecebimento)
                                  : "Sem previsão"}
                            </TableCell>
                          ) : null}
                          <TableCell className="py-2 text-right tabular-nums">
                            {brl(numberValue(item.vgv))}
                          </TableCell>
                          <TableCell className="py-2 text-right font-semibold tabular-nums">
                            {commissionValue(item) == null
                              ? "—"
                              : brl(numberValue(commissionValue(item)))}
                          </TableCell>
                          <TableCell
                            className="py-2 whitespace-nowrap"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {canEditFin && item.status !== "rascunho" ? (
                              <Select
                                value={item.status}
                                onValueChange={(value) =>
                                  void handleStatus(
                                    item,
                                    value as ComissaoStatus,
                                  )
                                }
                              >
                                <SelectTrigger className="h-9 w-auto gap-1 border-0 bg-transparent p-0 text-sm shadow-none dark:bg-transparent dark:focus:bg-transparent">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      statusBadgeClass(item.status),
                                      "h-7 w-auto text-[13px]",
                                    )}
                                  >
                                    {statusLabel(item.status)}
                                  </Badge>
                                </SelectTrigger>
                                <SelectContent>
                                  {STATUS_OPTIONS.map((option) => (
                                    <SelectItem
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge
                                variant="outline"
                                className={cn(
                                  statusBadgeClass(item.status),
                                  "h-7 w-auto text-[13px]",
                                )}
                              >
                                {statusLabel(item.status)}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell
                            className="py-2 text-right whitespace-nowrap"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1">
                              {canEditFin &&
                              !parcelada &&
                              parcelaPodePagar(
                                item,
                                parcelasDaComissao(item)[0]?.status,
                              ) ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className={RECEBER_BTN}
                                  onClick={() => {
                                    const parcela = parcelasDaComissao(
                                      item,
                                    )[0] ?? {
                                      numero: 1,
                                      percentual: 100,
                                      valor: numberValue(item.comissaoBruta),
                                      vencimento: item.dataPrevistaRecebimento,
                                      status: "pendente" as const,
                                    };
                                    openPagarParcela(item, parcela);
                                  }}
                                >
                                  <Banknote className="mr-1 size-3.5" />
                                  Receber
                                </Button>
                              ) : null}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Ações da comissão"
                                    title="Ações"
                                  >
                                    <MoreHorizontal className="size-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-44"
                                >
                                  <DropdownMenuItem
                                    onClick={() => setDetail(item)}
                                  >
                                    <Eye className="mr-2 size-4" />
                                    Ver detalhes
                                  </DropdownMenuItem>
                                  {canEditFin &&
                                  String(item.status) !== "rascunho" ? (
                                    <DropdownMenuItem
                                      onClick={() => setDetail(item)}
                                    >
                                      <Banknote className="mr-2 size-4" />
                                      Pagamentos
                                    </DropdownMenuItem>
                                  ) : null}
                                  {canEditFin ? (
                                    <DropdownMenuItem
                                      onClick={() => openEdit(item)}
                                    >
                                      <Pencil className="mr-2 size-4" />
                                      Editar
                                    </DropdownMenuItem>
                                  ) : null}
                                  {canDeleteFin ? (
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() => setDeleteTarget(item)}
                                    >
                                      <Trash2 className="mr-2 size-4" />
                                      Excluir
                                    </DropdownMenuItem>
                                  ) : null}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                        {parcelada && expanded
                          ? parcelasDaComissao(item).map((parcela, index, lista) => (
                              <TableRow
                                key={`${item.id}-parcela-${parcela.numero}`}
                                className={cn(
                                  "cursor-pointer",
                                  compartilhada
                                    ? COMISSAO_COMPARTILHADA_FILHA
                                    : COMISSAO_PARCELADA_FILHA,
                                )}
                                onClick={() =>
                                  setParcelaDetalhe({ comissao: item, parcela })
                                }
                              >
                                <TableCell className="py-2">
                                  <TreeChildLead
                                    last={index === lista.length - 1}
                                  >
                                    <div className="flex flex-col gap-0.5">
                                      <span className="text-sm font-medium">
                                        Parcela {parcela.numero}/{resumo.n}
                                      </span>
                                      <span className="text-sm text-muted-foreground">
                                        {corretores}
                                        {parcela.dataPagamento
                                          ? ` · pago em ${formatDate(parcela.dataPagamento)}`
                                          : ""}
                                      </span>
                                    </div>
                                  </TreeChildLead>
                                </TableCell>
                                <TableCell className="py-2 text-sm">
                                  {relationName(item.equipe)}
                                </TableCell>
                                <TableCell className="py-2 text-sm">
                                  {relationName(item.empreendimento)}
                                </TableCell>
                                <TableCell className="py-2 whitespace-nowrap text-sm tabular-nums">
                                  {formatDate(item.dataVenda)}
                                </TableCell>
                                {mostrarPrevisao ? (
                                  <TableCell className="py-2 whitespace-nowrap text-sm tabular-nums">
                                    {parcela.semPrevisao || !parcela.vencimento
                                      ? "Sem previsão"
                                      : formatDate(parcela.vencimento)}
                                  </TableCell>
                                ) : null}
                                <TableCell className="py-2 text-right text-sm tabular-nums">
                                  {brl(numberValue(item.vgv))}
                                </TableCell>
                                <TableCell className="py-2 text-right text-sm font-semibold tabular-nums">
                                  {brl(numberValue(parcela.valor))}
                                </TableCell>
                                <TableCell className="py-2">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      statusBadgeClass(
                                        parcela.status === "paga"
                                          ? "paga"
                                          : parcela.status === "atrasado"
                                            ? "atrasado"
                                            : "pendente",
                                      ),
                                      "h-7 w-auto text-[13px]",
                                    )}
                                  >
                                    {parcela.status === "paga"
                                      ? "Paga"
                                      : parcela.status === "atrasado"
                                        ? "Atrasada"
                                        : "Pendente"}
                                  </Badge>
                                </TableCell>
                                <TableCell
                                  className="py-2 text-right"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  {canEditFin &&
                                  parcelaPodePagar(item, parcela.status) ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className={RECEBER_BTN}
                                      onClick={() =>
                                        openPagarParcela(item, parcela)
                                      }
                                    >
                                      <Banknote className="mr-1 size-3.5" />
                                      Receber parcela
                                    </Button>
                                  ) : null}
                                </TableCell>
                              </TableRow>
                            ))
                          : null}
                      </Fragment>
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
          </div>
        </div>
      )}
      {vista === "tabela" ? (
        <p className="mt-2 mb-4 text-xs text-muted-foreground">
          VGV filtrado: {brl(kpis.vgv)} · {rows.length} de {items.length}{" "}
          comissão(ões)
        </p>
      ) : (
        <p className="mt-3 mb-4 text-xs text-muted-foreground">
          {mostrarPrevisao
            ? `${calendarRows.filter((item) => item.dataPrevistaRecebimento || item.parcelas?.some((parcela) => parcela.vencimento || parcela.dataPagamento)).length} comissão(ões) com data · clique no dia para ver o detalhe.`
            : "As datas de previsão estão ocultas para o seu perfil."}
        </p>
      )}

      <GuardarComprovanteDialog
        alvo={comprovanteAlvo}
        onClose={() => setComprovanteAlvo(null)}
      />

      <ComissaoLancamentoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={mode}
        editing={editingItem}
        onSaved={(item, { created }) => {
          const jaEstavaPaga =
            editingItem?.id === item.id && editingItem.status === "paga";
          upsert(item);
          setLista(item.status === "rascunho" ? "rascunhos" : "lancadas");
          if (item.status === "paga" && !jaEstavaPaga) {
            setComprovanteAlvo({
              entityType: "financeiro_comissao",
              entityId: item.id,
              descricao: relationName(item.cliente),
            });
          }
          if (created) {
            setPeriodo("tudo");
            setRecebimento("todos");
            setEquipe("todos");
            setSearch("");
            void load();
          }
        }}
      />

      <FormDialogShell
        open={Boolean(detail)}
        onOpenChange={(open) => !open && closeDetail()}
        icon={<Eye className="size-5" />}
        title="Detalhes da comissão"
        description={
          detail
            ? `${relationName(detail.cliente)} · ${relationName(detail.empreendimento)}`
            : undefined
        }
        className="max-w-2xl"
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => closeDetail()}
            >
              Fechar
            </Button>
            {canEditFin && detail && (
              <Button
                type="button"
                onClick={() => {
                  const item = detail;
                  closeDetail();
                  openEdit(item);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Editar
              </Button>
            )}
          </FormDialogActions>
        }
      >
        {detail && (
          <FormDialogBody>
            <FormSection title="Venda">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField
                  label="Cliente"
                  value={relationName(detail.cliente)}
                />
                <DetailField
                  label="Empreendimento"
                  value={relationName(detail.empreendimento)}
                />
                <DetailField
                  label="Corretor"
                  value={nomesCorretoresDaComissao(detail)}
                />
                <DetailField
                  label="Gerente"
                  value={nomesGerentesDaComissao(detail)}
                />
                <DetailField
                  label="Equipe"
                  value={relationName(detail.equipe)}
                />
                <DetailField
                  label="Data da venda"
                  value={formatDate(detail.dataVenda)}
                />
                {mostrarPrevisao ? (
                  <DetailField
                    label="Previsto recebimento"
                    value={
                      detail.dataPrevistaRecebimento
                        ? formatDate(detail.dataPrevistaRecebimento)
                        : "Sem previsão"
                    }
                  />
                ) : null}
                <DetailField label="VGV" value={brl(numberValue(detail.vgv))} />
                <DetailField
                  label="Status"
                  value={
                    <Badge
                      variant="outline"
                      className={statusBadgeClass(detail.status)}
                    >
                      {statusLabel(detail.status)}
                    </Badge>
                  }
                />
                <DetailField
                  label="Observação"
                  value={detail.observacao?.trim() || "—"}
                />
              </div>
            </FormSection>

            <ComprovantesLista
              entityType="financeiro_comissao"
              entityId={detail.id}
            />

            {isCorretorViewer ? (
              <>
                <FormSection title="Sua comissão" className="bg-muted/20">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DetailField
                      label="Participação"
                      value={`${numberValue(detail.percentualCorretor).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="Valor a receber"
                      value={
                        <span className="font-semibold text-primary">
                          {brl(numberValue(detail.valorCorretor))}
                        </span>
                      }
                    />
                  </div>
                </FormSection>
                {numberValue(detail.valorPremiacaoCorretor) > 0 && (
                  <FormSection title="Sua premiação">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DetailField
                        label="Participação"
                        value={`${numberValue(detail.percentualPremiacaoCorretor).toLocaleString("pt-BR")}%`}
                      />
                      <DetailField
                        label="Valor"
                        value={brl(numberValue(detail.valorPremiacaoCorretor))}
                      />
                    </div>
                  </FormSection>
                )}
              </>
            ) : (
              <>
                <FormSection title="Percentuais">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField
                      label={isSolo ? "Comissão" : "Imobiliária"}
                      value={`${numberValue(detail.percentualImobiliaria).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="ISS"
                      value={`${numberValue(detail.percentualIss).toLocaleString("pt-BR")}%`}
                    />
                    <DetailField
                      label="Tributos"
                      value={`${numberValue(detail.percentualTributos).toLocaleString("pt-BR")}%`}
                    />
                    {fatiasDoPapel(detail, "corretor").length > 1 ? (
                      fatiasDoPapel(detail, "corretor").map((fatia) => (
                        <DetailField
                          key={`pct-corretor-${fatia.userId}`}
                          label={`Corretor · ${fatia.nome}`}
                          value={`${numberValue(fatia.percentual).toLocaleString("pt-BR")}%`}
                        />
                      ))
                    ) : (
                      <DetailField
                        label={isSolo ? "Uso pessoal" : "Corretor"}
                        value={`${numberValue(detail.percentualCorretor).toLocaleString("pt-BR")}%`}
                      />
                    )}
                    {!isSolo ? (
                      fatiasDoPapel(detail, "gerente").length > 1 ? (
                        fatiasDoPapel(detail, "gerente").map((fatia) => (
                          <DetailField
                            key={`pct-gerente-${fatia.userId}`}
                            label={`Gerente · ${fatia.nome}`}
                            value={`${numberValue(fatia.percentual).toLocaleString("pt-BR")}%`}
                          />
                        ))
                      ) : (
                        <DetailField
                          label="Gerente"
                          value={`${numberValue(detail.percentualGerente).toLocaleString("pt-BR")}%`}
                        />
                      )
                    ) : null}
                    <DetailField
                      label="Caixa"
                      value={`${numberValue(detail.percentualCaixa).toLocaleString("pt-BR")}%`}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Sócios"
                        value={`${numberValue(detail.percentualSocios).toLocaleString("pt-BR")}%`}
                      />
                    ) : null}
                  </div>
                </FormSection>

                <FormSection title="Valores calculados" className="bg-muted/20">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {detail.notaFiscal ? (
                      <DetailField
                        label="Nota fiscal"
                        value={
                          <span className="space-y-1">
                            <span className="block">
                              NF {detail.notaFiscal.numero}
                            </span>
                            {detail.notaFiscal.cliente ? (
                              <span className="block">
                                Cliente: {detail.notaFiscal.cliente}
                              </span>
                            ) : null}
                            {detail.notaFiscal.vgv != null ? (
                              <span className="block">
                                VGV: {brl(detail.notaFiscal.vgv)}
                              </span>
                            ) : null}
                            {detail.notaFiscal.corretor ? (
                              <span className="block">
                                Corretor: {detail.notaFiscal.corretor}
                              </span>
                            ) : null}
                            {detail.notaFiscal.construtora ? (
                              <span className="block">
                                Construtora: {detail.notaFiscal.construtora}
                              </span>
                            ) : null}
                            {detail.notaFiscal.empreendimento ? (
                              <span className="block">
                                Empreendimento:{" "}
                                {detail.notaFiscal.empreendimento}
                              </span>
                            ) : null}
                            {detail.notaFiscal.torreBloco ? (
                              <span className="block">
                                Torre/bloco: {detail.notaFiscal.torreBloco}
                              </span>
                            ) : null}
                            {detail.notaFiscal.dataEmissao ? (
                              <span className="block">
                                Emissão:{" "}
                                {formatDate(detail.notaFiscal.dataEmissao)}
                              </span>
                            ) : null}
                            {detail.notaFiscal.arquivoUrl ? (
                              <a
                                className="block text-primary underline"
                                href={detail.notaFiscal.arquivoUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {detail.notaFiscal.arquivoNome ||
                                  "Abrir arquivo"}
                              </a>
                            ) : null}
                          </span>
                        }
                      />
                    ) : null}
                    <DetailField
                      label="Comissão bruta"
                      value={brl(numberValue(detail.comissaoBruta))}
                    />
                    {(detail.parcelas?.length ?? 0) > 0 ? (
                      detail.parcelas?.map((parcela) => (
                        <DetailField
                          key={`parcela-${parcela.numero}`}
                          label={`Parcela ${parcela.numero}`}
                          value={
                            <span className="space-y-1">
                              <span className="block">
                                {brl(numberValue(parcela.valor))}
                                {parcela.semPrevisao || !parcela.vencimento
                                  ? " · Sem previsão"
                                  : ` · ${formatDate(parcela.vencimento)}`}
                              </span>
                              <span className="block text-muted-foreground">
                                {parcela.status === "paga"
                                  ? `Paga${parcela.dataPagamento ? ` em ${formatDate(parcela.dataPagamento)}` : ""}`
                                  : parcela.status === "atrasado"
                                    ? "Atrasada"
                                    : "Pendente"}
                              </span>
                              {canEditFin &&
                              parcelaPodePagar(detail, parcela.status) ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className={cn("mt-1", RECEBER_BTN)}
                                  onClick={() =>
                                    openPagarParcela(detail, parcela)
                                  }
                                >
                                  <Banknote className="mr-1 size-3.5" />
                                  Receber parcela
                                </Button>
                              ) : null}
                            </span>
                          }
                        />
                      ))
                    ) : (
                      <DetailField
                        label="Recebimento"
                        value="1 parcela · 100%"
                      />
                    )}
                    <DetailField
                      label="ISS"
                      value={brl(numberValue(detail.valorIss))}
                    />
                    <DetailField
                      label="Tributos"
                      value={brl(numberValue(detail.valorTributos))}
                    />
                    <DetailField
                      label="Comissão líquida"
                      value={
                        <span className="font-semibold text-primary">
                          {brl(numberValue(detail.comissaoLiquida))}
                        </span>
                      }
                    />
                    {fatiasDoPapel(detail, "corretor").length > 1 ? (
                      fatiasDoPapel(detail, "corretor").map((fatia) => (
                        <DetailField
                          key={`valor-corretor-${fatia.userId}`}
                          label={`Corretor · ${fatia.nome}`}
                          value={brl(numberValue(fatia.valor))}
                        />
                      ))
                    ) : (
                      <DetailField
                        label={isSolo ? "Uso pessoal" : "Corretor"}
                        value={brl(numberValue(detail.valorCorretor))}
                      />
                    )}
                    {!isSolo ? (
                      fatiasDoPapel(detail, "gerente").length > 1 ? (
                        fatiasDoPapel(detail, "gerente").map((fatia) => (
                          <DetailField
                            key={`valor-gerente-${fatia.userId}`}
                            label={`Gerente · ${fatia.nome}`}
                            value={brl(numberValue(fatia.valor))}
                          />
                        ))
                      ) : (
                        <DetailField
                          label="Gerente"
                          value={brl(numberValue(detail.valorGerente))}
                        />
                      )
                    ) : null}
                    <DetailField
                      label="Caixa"
                      value={brl(numberValue(detail.valorCaixa))}
                    />
                    {!isSolo ? (
                      <DetailField
                        label="Sócios"
                        value={brl(numberValue(detail.valorSocios))}
                      />
                    ) : null}
                  </div>
                </FormSection>

                {numberValue(detail.valorPremiacao) > 0 && (
                  <FormSection title="Premiação">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <DetailField
                        label="Valor total"
                        value={brl(numberValue(detail.valorPremiacao))}
                      />
                      <DetailField
                        label={isSolo ? "Uso pessoal" : "Corretor"}
                        value={`${brl(numberValue(detail.valorPremiacaoCorretor))} (${numberValue(detail.percentualPremiacaoCorretor).toLocaleString("pt-BR")}%)`}
                      />
                      <DetailField
                        label={isSolo ? "Tributos" : "Imposto"}
                        value={`${brl(numberValue(detail.valorPremiacaoImposto))} (${numberValue(detail.percentualPremiacaoImposto).toLocaleString("pt-BR")}%)`}
                      />
                      <DetailField
                        label={isSolo ? "Caixa" : "Imobiliária"}
                        value={`${brl(numberValue(detail.valorPremiacaoImobiliaria))} (${numberValue(detail.percentualPremiacaoImobiliaria).toLocaleString("pt-BR")}%)`}
                      />
                      {!isSolo ? (
                        <DetailField
                          label="Gerente"
                          value={`${brl(numberValue(detail.valorPremiacaoGerente))} (${numberValue(detail.percentualPremiacaoGerente).toLocaleString("pt-BR")}%)`}
                        />
                      ) : null}
                      <DetailField
                        label="Valor restante"
                        value={brl(numberValue(detail.valorPremiacaoRestante))}
                      />
                    </div>
                  </FormSection>
                )}
                {canEditFin && String(detail.status) !== "rascunho" ? (
                  <FormSection title="Pagamentos da comissão">
                    <p className="text-xs text-muted-foreground">
                      Aqui saem os valores a pagar: corretor, gerente, ISS e
                      tributos. O botão Receber da lista só registra a entrada
                      da imobiliária.
                    </p>
                    <div className="space-y-2">
                      {(detail.pagamentos ?? []).length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Nenhum pagamento gerado para esta comissão.
                        </p>
                      ) : (
                        detail.pagamentos?.map((pagamento) => {
                          const pago = pagamento.status === "pago";
                          return (
                            <div
                              key={pagamento.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2"
                            >
                              <div>
                                <p className="text-sm font-medium">
                                  {PAGAMENTO_LABEL[pagamento.papel ?? ""] ??
                                    pagamento.papel}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {brl(numberValue(pagamento.valor))}
                                  {pago && pagamento.dataPagamento
                                    ? ` · pago em ${formatDate(pagamento.dataPagamento)}`
                                    : ` · vence ${formatDate(pagamento.vencimento)}`}
                                </p>
                              </div>
                              {pago ? (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    statusBadgeClass("paga"),
                                    "w-auto",
                                  )}
                                >
                                  Pago
                                </Badge>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className={RECEBER_BTN}
                                  onClick={() => {
                                    setPagamentoAlvo({
                                      comissao: detail,
                                      papel: pagamento.papel ?? "",
                                      valor: numberValue(pagamento.valor),
                                    });
                                    setConstrutoraPagamento(
                                      detail.construtora?.trim() ||
                                        detail.notaFiscal?.construtora?.trim() ||
                                        "",
                                    );
                                    if (
                                      !detail.construtora?.trim() &&
                                      !detail.notaFiscal?.construtora?.trim() &&
                                      detail.documentacaoId
                                    ) {
                                      void fetchDocumentacao(detail.documentacaoId)
                                        .then((ficha) => {
                                          setConstrutoraPagamento(
                                            ficha.construtora?.nome?.trim() || "",
                                          );
                                        })
                                        .catch(() => undefined);
                                    }
                                    setPagamentoData(todayIso());
                                    setDocNotaNumero(
                                      detail.notaFiscal?.numero ?? "",
                                    );
                                    setDocNotaArquivo(null);
                                    setDocComprovante(null);
                                  }}
                                >
                                  Pagar
                                </Button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </FormSection>
                ) : null}
              </>
            )}
          </FormDialogBody>
        )}
      </FormDialogShell>

      <FormDialogShell
        open={Boolean(pagarAlvo)}
        onOpenChange={(open) => !open && setPagarAlvo(null)}
        icon={<Banknote className="size-5" />}
        title="Receber parcela"
        description={
          pagarAlvo
            ? `${relationName(pagarAlvo.comissao.cliente)} · Parcela ${pagarAlvo.numero}`
            : undefined
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPagarAlvo(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={pagando}
              onClick={() => void handlePagarParcela()}
            >
              {pagando ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              Confirmar recebimento
            </Button>
          </FormDialogActions>
        }
      >
        {pagarAlvo ? (
          <FormDialogBody className="mx-auto w-full max-w-5xl">
            <DiscriminadoPagamento
              comissao={pagarAlvo.comissao}
              parcela={pagarAlvo.parcela}
              construtora={construtoraPagamento}
              hideValues={hideValues}
              isSolo={isSolo}
              isCorretorViewer={isCorretorViewer}
              role={role}
            />
            <FormSection title="Recebimento">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Valor da parcela
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {brl(pagarAlvo.valor)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <p className="text-xs text-muted-foreground">Vencimento</p>
                  <p className="mt-1 text-lg font-semibold">
                    {pagarAlvo.vencimento
                      ? formatDate(pagarAlvo.vencimento)
                      : "Sem previsão"}
                  </p>
                </div>
                <div className="space-y-1.5 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <Label htmlFor="comissao-parcela-pagamento">
                    Data do recebimento
                  </Label>
                  <Input
                    id="comissao-parcela-pagamento"
                    type="date"
                    value={pagarData}
                    onChange={(event) => setPagarData(event.target.value)}
                  />
                </div>
              </div>
            </FormSection>
            <FormSection title="Documentos">
              <p className="text-xs text-muted-foreground">
                Envie a nota fiscal e o comprovante nesta mesma tela. Os dois
                ficam guardados na comissão.
              </p>
              <ComissaoDocumentosFields
                notaNumero={docNotaNumero}
                onNotaNumeroChange={setDocNotaNumero}
                notaArquivo={docNotaArquivo}
                onNotaArquivoChange={(file) => void preencherNumeroDaNota(file)}
                comprovante={docComprovante}
                onComprovanteChange={setDocComprovante}
                notaVinculada={pagarAlvo.comissao.notaFiscal}
              />
            </FormSection>
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <FormDialogShell
        open={Boolean(pagamentoAlvo)}
        onOpenChange={(open) => !open && setPagamentoAlvo(null)}
        icon={<Banknote className="size-5" />}
        title="Pagar comissão"
        description={
          pagamentoAlvo
            ? `${PAGAMENTO_LABEL[pagamentoAlvo.papel] ?? pagamentoAlvo.papel} · ${relationName(pagamentoAlvo.comissao.cliente)}`
            : undefined
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPagamentoAlvo(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={pagando}
              onClick={() => void handlePagarObrigacao()}
            >
              {pagando ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              Confirmar pagamento
            </Button>
          </FormDialogActions>
        }
      >
        {pagamentoAlvo ? (
          <FormDialogBody className="mx-auto w-full max-w-5xl">
            <DiscriminadoPagamento
              comissao={pagamentoAlvo.comissao}
              construtora={construtoraPagamento}
              hideValues={hideValues}
              isSolo={isSolo}
              isCorretorViewer={isCorretorViewer}
              role={role}
            />
            <FormSection title="Pagamento">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <p className="text-xs text-muted-foreground">Valor</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {brl(pagamentoAlvo.valor)}
                  </p>
                </div>
                <div className="space-y-1.5 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <Label htmlFor="comissao-obrigacao-pagamento">
                    Data do pagamento
                  </Label>
                  <Input
                    id="comissao-obrigacao-pagamento"
                    type="date"
                    value={pagamentoData}
                    onChange={(event) => setPagamentoData(event.target.value)}
                  />
                </div>
              </div>
            </FormSection>
            <FormSection title="Documentos">
              <p className="text-xs text-muted-foreground">
                Envie a nota fiscal e o comprovante nesta mesma tela. Os dois
                ficam guardados na comissão.
              </p>
              <ComissaoDocumentosFields
                notaNumero={docNotaNumero}
                onNotaNumeroChange={setDocNotaNumero}
                notaArquivo={docNotaArquivo}
                onNotaArquivoChange={(file) => void preencherNumeroDaNota(file)}
                comprovante={docComprovante}
                onComprovanteChange={setDocComprovante}
                notaVinculada={pagamentoAlvo.comissao.notaFiscal}
              />
            </FormSection>
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <FormDialogShell
        open={Boolean(parcelaDetalhe)}
        onOpenChange={(open) => !open && setParcelaDetalhe(null)}
        icon={<Percent className="size-5" />}
        title={
          parcelaDetalhe
            ? `Parcela ${parcelaDetalhe.parcela.numero}/${parcelasDaComissao(parcelaDetalhe.comissao).length}`
            : "Parcela"
        }
        description={
          parcelaDetalhe
            ? `${relationName(parcelaDetalhe.comissao.cliente)} · ${relationName(parcelaDetalhe.comissao.empreendimento)}`
            : undefined
        }
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setParcelaDetalhe(null)}
            >
              Fechar
            </Button>
            {parcelaDetalhe &&
            canEditFin &&
            parcelaPodePagar(
              parcelaDetalhe.comissao,
              parcelaDetalhe.parcela.status,
            ) ? (
              <Button
                type="button"
                onClick={() => {
                  const alvo = parcelaDetalhe;
                  setParcelaDetalhe(null);
                  openPagarParcela(alvo.comissao, alvo.parcela);
                }}
              >
                Receber parcela
              </Button>
            ) : null}
          </FormDialogActions>
        }
      >
        {parcelaDetalhe ? (
          <FormDialogBody className="mx-auto w-full max-w-5xl">
            {(() => {
              const rateio = rateioDaParcela(
                parcelaDetalhe.comissao,
                parcelaDetalhe.parcela,
              );
              const valor = (amount: number) => (
                <span className={cn(hideValues && "select-none blur-[8px]")}>
                  {brl(amount)}
                </span>
              );
              const linha = (
                label: string,
                percentual: number,
                amount: number,
              ) => (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">
                      {percentual.toLocaleString("pt-BR")}%
                    </p>
                  </div>
                  <p className="text-base font-semibold tabular-nums">
                    {valor(amount)}
                  </p>
                </div>
              );
              return (
                <>
                  <FormSection title="Parcela">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground">
                          Comissão bruta
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums">
                          {valor(rateio.bruta)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground">
                          Comissão líquida
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums">
                          {valor(rateio.liquida)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground">
                          Vencimento
                        </p>
                        <p className="mt-1 text-lg font-semibold">
                          {parcelaDetalhe.parcela.semPrevisao ||
                          !parcelaDetalhe.parcela.vencimento
                            ? "Sem previsão"
                            : formatDate(parcelaDetalhe.parcela.vencimento)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-border/70 bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground">Status</p>
                        <p className="mt-1 text-lg font-semibold">
                          {parcelaDetalhe.parcela.status === "paga"
                            ? "Paga"
                            : parcelaDetalhe.parcela.status === "atrasado"
                              ? "Atrasada"
                              : "Pendente"}
                        </p>
                      </div>
                    </div>
                  </FormSection>
                  {isCorretorViewer ? (
                    <FormSection title="Sua parte">
                      {linha(
                        isSolo ? "Uso pessoal" : "Corretor",
                        rateio.percentualCorretor,
                        rateio.corretor,
                      )}
                    </FormSection>
                  ) : (
                    <>
                      {role !== "gerente" ? (
                        <FormSection title="A receber">
                          <div className="grid gap-3 sm:grid-cols-2">
                            {linha(
                              isSolo ? "Caixa" : "Caixa da imobiliária",
                              rateio.percentualCaixa,
                              rateio.caixa,
                            )}
                            {!isSolo
                              ? linha(
                                  "Sócios",
                                  rateio.percentualSocios,
                                  rateio.socios,
                                )
                              : null}
                          </div>
                        </FormSection>
                      ) : null}
                      <FormSection title="A pagar">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {linha(
                            isSolo ? "Uso pessoal" : "Corretor",
                            rateio.percentualCorretor,
                            rateio.corretor,
                          )}
                          {!isSolo
                            ? linha(
                                "Gerente",
                                rateio.percentualGerente,
                                rateio.gerente,
                              )
                            : null}
                          {linha("ISS", rateio.percentualIss, rateio.iss)}
                          {linha(
                            "Tributos",
                            rateio.percentualTributos,
                            rateio.tributos,
                          )}
                        </div>
                      </FormSection>
                    </>
                  )}
                </>
              );
            })()}
          </FormDialogBody>
        ) : null}
      </FormDialogShell>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir comissão?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação removerá a comissão de{" "}
              {relationName(deleteTarget?.cliente)} e não poderá ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
