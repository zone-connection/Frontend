import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { ArquivoNotaField } from "@/components/arquivo-nota-field";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { IdSearchSelect } from "@/components/id-search-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import { uploadArquivo } from "@/lib/arquivos-api";
import { getSession } from "@/lib/auth";
import { fetchConstrutoras, type Construtora } from "@/lib/construtoras-api";
import {
  fetchDocumentacaoCorretores,
  type DocumentacaoCorretor,
} from "@/lib/documentacao-api";
import {
  fetchEmpreendimentos,
  type Empreendimento,
} from "@/lib/empreendimentos-api";
import {
  createComissao,
  createComissaoComVendaAvulsa,
  createTituloComissao,
  createTituloComissaoAvulsa,
  fetchVendasElegiveisComissao,
  fetchVendasElegiveisTituloComissao,
  fetchNotasFiscais,
  saveNotaFiscal,
  updateComissao,
  type Comissao,
  type NotaFiscal,
  type ComissaoRelacionamento,
  type ComissaoStatus,
  type VendaElegivelComissao,
} from "@/lib/financeiro-api";
import { BRAND_GRADIENT_BTN, BRAND_GRADIENT_STYLE } from "@/lib/brand-gradient";
import { brl, formatDate } from "@/lib/financeiro-mock";
import {
  MAX_PARCELAS_COMISSAO,
  quantidadeParcelasNumero,
  vencimentoPadraoParcela,
} from "@/lib/comissao-parcelas";
import {
  formatMoneyInput,
  maskMoneyInput,
  parseOptionalMoneyInput,
} from "@/lib/money-input";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronsUpDown,
  FileText,
  Home,
  Loader2,
  Percent,
  Receipt,
  Trophy,
} from "lucide-react";

export type OrigemVendaComissao = "existente" | "avulsa";

export type ComissaoFormState = {
  origemVenda: OrigemVendaComissao;
  documentacaoId: string;
  clienteNome: string;
  vgv: string;
  dataVenda: string;
  corretorId: string;
  construtoraId: string;
  empreendimentoId: string;
  dataPrevistaRecebimento: string;
  semPrevisao: boolean;
  percentualImobiliaria: string;
  percentualIss: string;
  percentualTributos: string;
  percentualCorretor: string;
  percentualGerente: string;
  percentualCaixa: string;
  percentualSocios: string;
  valorPremiacao: string;
  percentualPremiacaoCorretor: string;
  percentualPremiacaoImposto: string;
  percentualPremiacaoImobiliaria: string;
  percentualPremiacaoGerente: string;
  quantidadeParcelas: string;
  percentualComissao: string;
  parcelasComissao: ParcelaComissaoForm[];
  status: ComissaoStatus;
  observacao: string;
};

export type ParcelaComissaoForm = {
  percentualImobiliaria: string;
  percentualIss: string;
  percentualTributos: string;
  percentualCorretor: string;
  percentualGerente: string;
  percentualCaixa: string;
  percentualSocios: string;
  vencimento: string;
  semPrevisao: boolean;
};

const EMPTY_FORM: ComissaoFormState = {
  origemVenda: "existente",
  documentacaoId: "",
  clienteNome: "",
  vgv: "",
  dataVenda: "",
  corretorId: "",
  construtoraId: "",
  empreendimentoId: "",
  dataPrevistaRecebimento: "",
  semPrevisao: false,
  percentualImobiliaria: "",
  percentualIss: "",
  percentualTributos: "",
  percentualCorretor: "",
  percentualGerente: "",
  percentualCaixa: "",
  percentualSocios: "",
  valorPremiacao: "",
  percentualPremiacaoCorretor: "",
  percentualPremiacaoImposto: "",
  percentualPremiacaoImobiliaria: "",
  percentualPremiacaoGerente: "",
  quantidadeParcelas: "1",
  percentualComissao: "",
  parcelasComissao: [parcelaComissaoVazia()],
  status: "pendente",
  observacao: "",
};

function recebimentoSemPrevisao(form: ComissaoFormState) {
  const quantidade = quantidadeParcelasNumero(form.quantidadeParcelas);
  if (quantidade <= 1) return form.semPrevisao;
  return Array.from({ length: quantidade }, (_, index) => {
    const parcela = form.parcelasComissao[index] ?? parcelaComissaoVazia(form);
    return parcela.semPrevisao;
  }).every(Boolean);
}

function aplicarSemPrevisaoNoRecebimento(
  form: ComissaoFormState,
  semPrevisao: boolean,
): ComissaoFormState {
  const quantidade = quantidadeParcelasNumero(form.quantidadeParcelas);
  return {
    ...form,
    semPrevisao,
    dataPrevistaRecebimento: semPrevisao ? "" : form.dataPrevistaRecebimento,
    parcelasComissao: Array.from({ length: quantidade }, (_, index) => {
      const atual = form.parcelasComissao[index] ?? parcelaComissaoVazia(form);
      return {
        ...atual,
        semPrevisao,
        vencimento: semPrevisao
          ? ""
          : atual.vencimento ||
            vencimentoPadraoParcela(form.dataPrevistaRecebimento, index),
      };
    }),
  };
}

function previsaoPayload(form: ComissaoFormState) {
  if (recebimentoSemPrevisao(form)) {
    return { semPrevisao: true };
  }
  const quantidade = quantidadeParcelasNumero(form.quantidadeParcelas);
  const primeiraData =
    quantidade > 1
      ? Array.from({ length: quantidade }, (_, index) => {
          const parcela =
            form.parcelasComissao[index] ?? parcelaComissaoVazia(form);
          return parcela.semPrevisao ? "" : parcela.vencimento;
        }).find(Boolean)
      : "";
  const data = primeiraData || form.dataPrevistaRecebimento;
  if (data) {
    return { dataPrevistaRecebimento: data };
  }
  return {};
}

function percentualTexto(value: number) {
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded);
}

function aplicarPercentualComissaoNasParcelas(
  parcelas: ParcelaComissaoForm[],
  total: number,
  quantidade: number,
): ParcelaComissaoForm[] {
  if (quantidade <= 1 || total <= 0) {
    return Array.from(
      { length: Math.max(1, quantidade) },
      (_, index) => parcelas[index] ?? parcelaComissaoVazia(),
    );
  }
  const percentuais = Array.from(
    { length: quantidade },
    () => Math.round((total / quantidade) * 10000) / 10000,
  );
  const somaAnterior = percentuais
    .slice(0, -1)
    .reduce(
      (acc, percentual) => Math.round((acc + percentual) * 10000) / 10000,
      0,
    );
  percentuais[quantidade - 1] =
    Math.round((total - somaAnterior) * 10000) / 10000;
  return percentuais.map((percentual, index) => ({
    ...(parcelas[index] ?? parcelaComissaoVazia()),
    percentualImobiliaria: percentualTexto(percentual),
  }));
}

function parcelaComissaoVazia(
  origem?: Partial<ParcelaComissaoForm>,
): ParcelaComissaoForm {
  return {
    percentualImobiliaria: origem?.percentualImobiliaria ?? "",
    percentualIss: origem?.percentualIss ?? "",
    percentualTributos: origem?.percentualTributos ?? "",
    percentualCorretor: origem?.percentualCorretor ?? "",
    percentualGerente: origem?.percentualGerente ?? "",
    percentualCaixa: origem?.percentualCaixa ?? "",
    percentualSocios: origem?.percentualSocios ?? "",
    vencimento: origem?.vencimento ?? "",
    semPrevisao: origem?.semPrevisao ?? false,
  };
}

function parcelaTemPercentuais(parcela: { percentualImobiliaria?: number }) {
  return Number(parcela.percentualImobiliaria) > 0;
}

function percentuaisDaParcela(parcela: ParcelaComissaoForm, isSolo: boolean) {
  const base = {
    percentualImobiliaria: numberValue(parcela.percentualImobiliaria),
    percentualIss: numberValue(parcela.percentualIss),
    percentualTributos: numberValue(parcela.percentualTributos),
    percentualCorretor: numberValue(parcela.percentualCorretor),
    percentualGerente: numberValue(parcela.percentualGerente),
    percentualCaixa: numberValue(parcela.percentualCaixa),
    percentualSocios: numberValue(parcela.percentualSocios),
  };
  if (!isSolo) return base;
  return {
    ...base,
    percentualGerente: 0,
    percentualSocios: 0,
  };
}

function previewDaComissao(
  vgv: number,
  percentages: ReturnType<typeof percentuaisDaParcela>,
) {
  const gross = (vgv * percentages.percentualImobiliaria) / 100;
  const iss = (gross * percentages.percentualIss) / 100;
  const afterIss = gross - iss;
  const taxes = (afterIss * percentages.percentualTributos) / 100;
  const net = afterIss - taxes;
  return {
    gross,
    iss,
    taxes,
    net,
    broker: (net * percentages.percentualCorretor) / 100,
    manager: (net * percentages.percentualGerente) / 100,
    cash: (net * percentages.percentualCaixa) / 100,
    partners: (net * percentages.percentualSocios) / 100,
  };
}

function somarPreviews(itens: Array<ReturnType<typeof previewDaComissao>>) {
  return itens.reduce(
    (acc, item) => ({
      gross: acc.gross + item.gross,
      iss: acc.iss + item.iss,
      taxes: acc.taxes + item.taxes,
      net: acc.net + item.net,
      broker: acc.broker + item.broker,
      manager: acc.manager + item.manager,
      cash: acc.cash + item.cash,
      partners: acc.partners + item.partners,
    }),
    {
      gross: 0,
      iss: 0,
      taxes: 0,
      net: 0,
      broker: 0,
      manager: 0,
      cash: 0,
      partners: 0,
    },
  );
}

const REGISTRAR_DOC_KEY = "crm_comissao_registrar_documentacao";

function readRegistrarDocumentacao() {
  try {
    return localStorage.getItem(REGISTRAR_DOC_KEY) === "1";
  } catch {
    return false;
  }
}

function writeRegistrarDocumentacao(value: boolean) {
  try {
    localStorage.setItem(REGISTRAR_DOC_KEY, value ? "1" : "0");
  } catch {
    /* preferência local; o lançamento segue mesmo sem storage */
  }
}

const STATUS_OPTIONS: { value: ComissaoStatus; label: string }[] = [
  { value: "pendente", label: "Pendente" },
  { value: "liberada", label: "Liberada" },
  { value: "paga", label: "Paga" },
];

export function relationName(
  value?: string | ComissaoRelacionamento | null,
  fallback = "—",
) {
  if (typeof value === "string") return value || fallback;
  return value?.nome || value?.name || fallback;
}

export function numberValue(value: string | number | undefined) {
  const parsed =
    typeof value === "number"
      ? value
      : Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function calculatePremiacaoRateio(input: {
  valor: number;
  percentualCorretor: number;
  percentualImposto: number;
  percentualImobiliaria: number;
  percentualGerente: number;
}) {
  const total = roundMoney(Math.max(0, input.valor));
  const fatia = (percentual: number) => roundMoney(total * (percentual / 100));
  let corretor = fatia(input.percentualCorretor);
  let imposto = fatia(input.percentualImposto);
  let imobiliaria = fatia(input.percentualImobiliaria);
  let gerente = fatia(input.percentualGerente);
  const somaPercentual =
    input.percentualCorretor +
    input.percentualImposto +
    input.percentualImobiliaria +
    input.percentualGerente;
  let restante = roundMoney(total - corretor - imposto - imobiliaria - gerente);
  if (Math.abs(somaPercentual - 100) < 0.001 && restante !== 0) {
    if (input.percentualGerente > 0) gerente = roundMoney(gerente + restante);
    else if (input.percentualImobiliaria > 0)
      imobiliaria = roundMoney(imobiliaria + restante);
    else if (input.percentualImposto > 0)
      imposto = roundMoney(imposto + restante);
    else corretor = roundMoney(corretor + restante);
    restante = 0;
  }
  return { corretor, imposto, imobiliaria, gerente, restante };
}

function agruparParticipantesPorEquipe(
  participantes: Array<{
    userId: string;
    papel: string;
    nome: string;
    equipeId: string | null;
    equipe: string;
  }>,
) {
  const blocos = new Map<
    string,
    {
      chave: string;
      equipe: string;
      corretores: typeof participantes;
      gerentes: typeof participantes;
    }
  >();
  for (const item of participantes) {
    const chave = item.equipeId || item.equipe || item.userId;
    const atual = blocos.get(chave) ?? {
      chave,
      equipe: item.equipe,
      corretores: [],
      gerentes: [],
    };
    if (item.papel === "gerente") atual.gerentes.push(item);
    else atual.corretores.push(item);
    blocos.set(chave, atual);
  }
  return [...blocos.values()];
}

const EMPTY_PARTICIPANTES: NonNullable<VendaElegivelComissao["participantes"]> =
  [];

function nomesCorretoresDaVenda(
  sale: VendaElegivelComissao | Comissao,
) {
  const participantes =
    "participantes" in sale && sale.participantes?.length
      ? sale.participantes
      : "participantesVenda" in sale
        ? (sale.participantesVenda ?? [])
        : [];
  const nomes = [
    ...new Set(
      participantes
        .filter((item) => item.papel !== "gerente" && item.nome.trim())
        .map((item) => item.nome.trim()),
    ),
  ];
  return nomes.length > 0 ? nomes.join(", ") : relationName(sale.corretor);
}

function vendaMaisDeUmaParte(sale: VendaElegivelComissao) {
  const lista = sale.participantes ?? [];
  const corretores = new Set(
    lista.filter((item) => item.papel !== "gerente").map((item) => item.userId),
  );
  const gerentes = new Set(
    lista.filter((item) => item.papel === "gerente").map((item) => item.userId),
  );
  return corretores.size > 1 || gerentes.size > 1;
}

function vendaComOutrosParticipantes(
  participantes: VendaElegivelComissao["participantes"] | Comissao["fatias"],
) {
  const lista = participantes ?? [];
  if (lista.length === 0) return false;
  const corretores = lista.filter((item) => item.papel === "corretor").length;
  const gerentes = lista.filter((item) => item.papel === "gerente").length;
  const equipes = new Set(
    lista
      .map((item) => ("equipeId" in item ? item.equipeId : null) || ("equipe" in item ? item.equipe : ""))
      .filter(Boolean),
  );
  return corretores > 1 || gerentes > 1 || equipes.size > 1 || lista.length > 2;
}

function toForm(comissao: Comissao): ComissaoFormState {
  return {
    ...EMPTY_FORM,
    documentacaoId: comissao.documentacaoId ?? "",
    dataPrevistaRecebimento: (comissao.dataPrevistaRecebimento ?? "").slice(
      0,
      10,
    ),
    semPrevisao:
      !comissao.dataPrevistaRecebimento &&
      !(comissao.parcelas ?? []).some(
        (parcela) => !parcela.semPrevisao && Boolean(parcela.vencimento),
      ),
    percentualImobiliaria: String(comissao.percentualImobiliaria ?? ""),
    percentualIss: String(comissao.percentualIss ?? ""),
    percentualTributos: String(comissao.percentualTributos ?? ""),
    percentualCorretor: String(comissao.percentualCorretor ?? ""),
    percentualGerente: String(comissao.percentualGerente ?? ""),
    percentualCaixa: String(comissao.percentualCaixa ?? ""),
    percentualSocios: String(comissao.percentualSocios ?? ""),
    valorPremiacao:
      comissao.valorPremiacao && comissao.valorPremiacao > 0
        ? formatMoneyInput(comissao.valorPremiacao)
        : "",
    percentualPremiacaoCorretor: String(
      comissao.percentualPremiacaoCorretor ?? "",
    ),
    percentualPremiacaoImposto: String(
      comissao.percentualPremiacaoImposto ?? "",
    ),
    percentualPremiacaoImobiliaria: String(
      comissao.percentualPremiacaoImobiliaria ?? "",
    ),
    percentualPremiacaoGerente: String(
      comissao.percentualPremiacaoGerente ?? "",
    ),
    quantidadeParcelas: String(
      comissao.quantidadeParcelas ?? comissao.parcelas?.length ?? 1,
    ),
    percentualComissao:
      (comissao.quantidadeParcelas ?? comissao.parcelas?.length ?? 1) > 1
        ? percentualTexto(
            (comissao.parcelas ?? []).reduce(
              (acc, parcela) =>
                acc + Number(parcela.percentualImobiliaria ?? 0),
              0,
            ) || Number(comissao.percentualImobiliaria ?? 0),
          )
        : "",
    parcelasComissao:
      comissao.parcelas && comissao.parcelas.length > 0
        ? comissao.parcelas.map((parcela) =>
            parcelaTemPercentuais(parcela)
              ? parcelaComissaoVazia({
                  percentualImobiliaria: String(
                    parcela.percentualImobiliaria ?? "",
                  ),
                  percentualIss: String(parcela.percentualIss ?? ""),
                  percentualTributos: String(parcela.percentualTributos ?? ""),
                  percentualCorretor: String(parcela.percentualCorretor ?? ""),
                  percentualGerente: String(parcela.percentualGerente ?? ""),
                  percentualCaixa: String(parcela.percentualCaixa ?? ""),
                  percentualSocios: String(parcela.percentualSocios ?? ""),
                  vencimento: parcela.semPrevisao
                    ? ""
                    : (parcela.vencimento ?? "").slice(0, 10),
                  semPrevisao:
                    Boolean(parcela.semPrevisao) ||
                    (!parcela.vencimento && !comissao.dataPrevistaRecebimento),
                })
              : parcelaComissaoVazia({
                  percentualImobiliaria: String(
                    comissao.percentualImobiliaria ?? "",
                  ),
                  percentualIss: String(comissao.percentualIss ?? ""),
                  percentualTributos: String(comissao.percentualTributos ?? ""),
                  percentualCorretor: String(comissao.percentualCorretor ?? ""),
                  percentualGerente: String(comissao.percentualGerente ?? ""),
                  percentualCaixa: String(comissao.percentualCaixa ?? ""),
                  percentualSocios: String(comissao.percentualSocios ?? ""),
                }),
          )
        : [
            parcelaComissaoVazia({
              percentualImobiliaria: String(
                comissao.percentualImobiliaria ?? "",
              ),
              percentualIss: String(comissao.percentualIss ?? ""),
              percentualTributos: String(comissao.percentualTributos ?? ""),
              percentualCorretor: String(comissao.percentualCorretor ?? ""),
              percentualGerente: String(comissao.percentualGerente ?? ""),
              percentualCaixa: String(comissao.percentualCaixa ?? ""),
              percentualSocios: String(comissao.percentualSocios ?? ""),
            }),
          ],
    status: comissao.status,
    observacao: comissao.observacao ?? "",
  };
}

function corretorLabel(user: DocumentacaoCorretor) {
  if (user.role === "gerente") return `${user.name} · Gerente`;
  if (user.role === "treinee") return `${user.name} · Treinee`;
  return user.name;
}

export function ComissaoLancamentoDialog({
  open,
  onOpenChange,
  mode,
  editing,
  onSaved,
  via = "comissao",
  createSuccessMessage = "Comissão lançada — já aparece em Contas a receber.",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  editing?: Comissao | null;
  onSaved?: (item: Comissao, context: { created: boolean }) => void;
  via?: "comissao" | "titulo";
  createSuccessMessage?: string;
}) {
  const session = getSession();
  const isSolo = session?.tenant?.plano === "solo";
  const [form, setForm] = useState<ComissaoFormState>(EMPTY_FORM);
  const [fatiasForm, setFatiasForm] = useState<Record<string, string>>({});
  const [eligibleSales, setEligibleSales] = useState<VendaElegivelComissao[]>(
    [],
  );
  const [loadingSales, setLoadingSales] = useState(false);
  const [salePickerOpen, setSalePickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [notaFiscalId, setNotaFiscalId] = useState("");
  const [notaArquivo, setNotaArquivo] = useState<File | null>(null);
  const [notaNumero, setNotaNumero] = useState("");
  const [corretores, setCorretores] = useState<DocumentacaoCorretor[]>([]);
  const [construtoras, setConstrutoras] = useState<Construtora[]>([]);
  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);
  const [registrarDocumentacao, setRegistrarDocumentacao] = useState(
    readRegistrarDocumentacao,
  );
  const [passo, setPasso] = useState(0);
  const [premiacaoAberta, setPremiacaoAberta] = useState(false);

  const isAvulsa = mode === "create" && form.origemVenda === "avulsa";

  const loadEligibleSales = useCallback(async () => {
    setLoadingSales(true);
    try {
      setEligibleSales(
        via === "titulo"
          ? await fetchVendasElegiveisTituloComissao()
          : await fetchVendasElegiveisComissao(),
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar as vendas elegíveis.",
      );
    } finally {
      setLoadingSales(false);
    }
  }, [via]);

  const loadCatalogs = useCallback(async () => {
    setLoadingCatalogs(true);
    try {
      const [nextCorretores, nextConstrutoras, nextEmpreendimentos] =
        await Promise.all([
          fetchDocumentacaoCorretores(),
          fetchConstrutoras(),
          fetchEmpreendimentos({ ativo: true }),
        ]);
      setCorretores(nextCorretores);
      if (isSolo && session?.id && mode !== "edit") {
        const me = nextCorretores.find((item) => item.id === session.id);
        if (me?.comissaoPercentual != null) {
          setForm((current) =>
            current.percentualCorretor
              ? current
              : {
                  ...current,
                  percentualCorretor: String(Number(me.comissaoPercentual)),
                  parcelasComissao: current.parcelasComissao.map((parcela) => ({
                    ...parcela,
                    percentualCorretor: String(Number(me.comissaoPercentual)),
                  })),
                },
          );
        }
      }
      setConstrutoras(nextConstrutoras);
      setEmpreendimentos(nextEmpreendimentos);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar corretor e empreendimentos.",
      );
    } finally {
      setLoadingCatalogs(false);
    }
  }, [isSolo, mode, session?.id]);

  useEffect(() => {
    if (!open) {
      setSalePickerOpen(false);
      setComprovante(null);
      return;
    }
    setComprovante(null);
    setPasso(0);
    setPremiacaoAberta(Number(editing?.valorPremiacao ?? 0) > 0);
    setNotaArquivo(null);
    setNotaNumero("");
    setNotaFiscalId(editing?.notaFiscalId ?? editing?.notaFiscal?.id ?? "");
    void fetchNotasFiscais()
      .then(setNotas)
      .catch(() => setNotas([]));
    if (mode === "edit" && editing) {
      setForm(toForm(editing));
      return;
    }
    setForm({
      ...EMPTY_FORM,
      ...(isSolo && session?.id ? { corretorId: session.id } : {}),
    });
    void loadEligibleSales();
    void loadCatalogs();
  }, [
    open,
    mode,
    editing,
    loadEligibleSales,
    loadCatalogs,
    isSolo,
    session?.id,
  ]);

  const selectedSale = useMemo(
    () =>
      eligibleSales.find((sale) => sale.documentacaoId === form.documentacaoId),
    [eligibleSales, form.documentacaoId],
  );
  const participantesVenda =
    selectedSale?.participantes && selectedSale.participantes.length > 0
      ? selectedSale.participantes
      : (editing?.participantesVenda ?? []).map((item) => ({
          userId: item.userId,
          papel: item.papel,
          percentualVgv: item.percentualVgv,
          nome: item.nome,
          equipeId: null as string | null,
          equipe: "",
          gerenteId: null as string | null,
          gerente: "",
        }));
  const rateioAtivo =
    !isSolo &&
    (vendaComOutrosParticipantes(participantesVenda) ||
      vendaComOutrosParticipantes(editing?.fatias));
  const participantesRateio = useMemo(() => {
    if (participantesVenda.length > 0) return participantesVenda;
    return (editing?.fatias ?? []).map((fatia) => ({
      userId: fatia.userId,
      papel: fatia.papel,
      percentualVgv: 0,
      nome: fatia.nome,
      equipeId: null as string | null,
      equipe: "",
      gerenteId: null as string | null,
      gerente: "",
    }));
  }, [editing?.fatias, participantesVenda]);
  useEffect(() => {
    if (!rateioAtivo) {
      setFatiasForm({});
      return;
    }
    setFatiasForm((current) => {
      const next: Record<string, string> = {};
      for (const item of participantesRateio) {
        const salva = editing?.fatias?.find((fatia) => fatia.userId === item.userId);
        const doPapel = participantesRateio.filter(
          (participante) => participante.papel === item.papel,
        );
        const peso = doPapel.reduce(
          (total, participante) => total + Number(participante.percentualVgv || 0),
          0,
        );
        const papelTotal =
          item.papel === "gerente"
            ? numberValue(editing?.percentualGerente)
            : numberValue(editing?.percentualCorretor);
        const padrao =
          peso > 0
            ? Math.round(
                ((papelTotal * Number(item.percentualVgv || 0)) / peso) * 100,
              ) / 100
            : doPapel.length > 0
              ? Math.round((papelTotal / doPapel.length) * 100) / 100
              : 0;
        next[item.userId] =
          current[item.userId] ??
          (salva ? String(salva.percentual) : padrao ? String(padrao) : "");
      }
      return next;
    });
  }, [editing?.fatias, participantesRateio, rateioAtivo]);
  const saleSummary = selectedSale ?? editing ?? null;
  const avulsoVgv = parseOptionalMoneyInput(form.vgv) ?? 0;
  const previewVgv = isAvulsa ? avulsoVgv : numberValue(saleSummary?.vgv);
  useEffect(() => {
    const quantidade = quantidadeParcelasNumero(form.quantidadeParcelas);
    const total = numberValue(form.percentualComissao);
    if (quantidade <= 1 || total <= 0) return;
    const parcelas = form.parcelasComissao.slice(0, quantidade);
    if (parcelas.some((parcela) => parcela.percentualImobiliaria)) return;
    setForm((current) => ({
      ...current,
      parcelasComissao: aplicarPercentualComissaoNasParcelas(
        current.parcelasComissao,
        total,
        quantidade,
      ),
    }));
  }, [form.parcelasComissao, form.percentualComissao, form.quantidadeParcelas]);
  function dadosNotaDoLancamento() {
    const nome = (value?: string | ComissaoRelacionamento | null) => {
      const text = relationName(value, "");
      return text === "—" ? "" : text;
    };
    const corretorAvulso = corretores.find(
      (item) => item.id === form.corretorId,
    );
    const construtoraAvulsa = construtoras.find(
      (item) => item.id === form.construtoraId,
    );
    const empreendimentoAvulso = empreendimentos.find(
      (item) => item.id === form.empreendimentoId,
    );
    return {
      cliente: nome(saleSummary?.cliente) || form.clienteNome.trim(),
      vgv: previewVgv || null,
      corretor: isAvulsa
        ? (corretorAvulso?.name ?? "")
        : nome(saleSummary?.corretor),
      construtora: isAvulsa
        ? (construtoraAvulsa?.nome ?? "")
        : (selectedSale?.construtora ?? ""),
      empreendimento: isAvulsa
        ? (empreendimentoAvulso?.nome ?? "")
        : nome(saleSummary?.empreendimento),
      torreBloco: selectedSale?.torreBloco ?? "",
    };
  }
  const filteredEmpreendimentos = useMemo(() => {
    if (!form.construtoraId) return empreendimentos;
    return empreendimentos.filter(
      (item) =>
        !item.construtoraId || item.construtoraId === form.construtoraId,
    );
  }, [empreendimentos, form.construtoraId]);

  const quantidadeParcelas = quantidadeParcelasNumero(form.quantidadeParcelas);
  const semPrevisaoRecebimento = recebimentoSemPrevisao(form);
  const parcelasAtivas = useMemo(() => {
    const origem = parcelaComissaoVazia(form);
    return Array.from(
      { length: quantidadeParcelas },
      (_, index) => form.parcelasComissao[index] ?? origem,
    );
  }, [form, quantidadeParcelas]);
  const percentages = useMemo(() => {
    const base =
      quantidadeParcelas > 1
        ? percentuaisDaParcela(
            parcelasAtivas[0] ?? parcelaComissaoVazia(form),
            isSolo,
          )
        : percentuaisDaParcela(parcelaComissaoVazia(form), isSolo);
    if (!rateioAtivo) return base;
    const somaPapel = (papel: "corretor" | "gerente") =>
      participantesRateio
        .filter((item) => item.papel === papel)
        .reduce((total, item) => total + numberValue(fatiasForm[item.userId]), 0);
    return {
      ...base,
      percentualCorretor: somaPapel("corretor"),
      percentualGerente: somaPapel("gerente"),
    };
  }, [
    fatiasForm,
    form,
    isSolo,
    parcelasAtivas,
    participantesRateio,
    quantidadeParcelas,
    rateioAtivo,
  ]);
  const splitTotal = isSolo
    ? percentages.percentualCorretor + percentages.percentualCaixa
    : percentages.percentualCorretor +
      percentages.percentualGerente +
      percentages.percentualCaixa +
      percentages.percentualSocios;
  const previewParcelas = useMemo(
    () =>
      parcelasAtivas.map((parcela) =>
        previewDaComissao(
          previewVgv,
          quantidadeParcelas > 1
            ? percentuaisDaParcela(parcela, isSolo)
            : percentages,
        ),
      ),
    [isSolo, parcelasAtivas, percentages, previewVgv, quantidadeParcelas],
  );
  const preview = useMemo(
    () =>
      quantidadeParcelas > 1
        ? somarPreviews(previewParcelas)
        : previewDaComissao(previewVgv, percentages),
    [percentages, previewParcelas, previewVgv, quantidadeParcelas],
  );
  const premiacaoValor = parseOptionalMoneyInput(form.valorPremiacao) ?? 0;
  const premiacaoPerc = {
    corretor: numberValue(form.percentualPremiacaoCorretor),
    imposto: numberValue(form.percentualPremiacaoImposto),
    imobiliaria: numberValue(form.percentualPremiacaoImobiliaria),
    gerente: isSolo ? 0 : numberValue(form.percentualPremiacaoGerente),
  };
  const premiacaoSplitTotal =
    premiacaoPerc.corretor +
    premiacaoPerc.imposto +
    premiacaoPerc.imobiliaria +
    premiacaoPerc.gerente;
  const premiacaoPreview = calculatePremiacaoRateio({
    valor: premiacaoValor,
    percentualCorretor: premiacaoPerc.corretor,
    percentualImposto: premiacaoPerc.imposto,
    percentualImobiliaria: premiacaoPerc.imobiliaria,
    percentualGerente: premiacaoPerc.gerente,
  });
  const premiacaoPayload = {
    valorPremiacao: premiacaoValor,
    percentualPremiacaoCorretor: premiacaoPerc.corretor,
    percentualPremiacaoImposto: premiacaoPerc.imposto,
    percentualPremiacaoImobiliaria: premiacaoPerc.imobiliaria,
    percentualPremiacaoGerente: premiacaoPerc.gerente,
  };
  const parcelasPayload =
    quantidadeParcelas > 1
      ? {
          quantidadeParcelas,
          parcelas: parcelasAtivas.map((parcela, index) => ({
            ...percentuaisDaParcela(parcela, isSolo),
            ...(rateioAtivo
              ? {
                  percentualCorretor: percentages.percentualCorretor,
                  percentualGerente: percentages.percentualGerente,
                }
              : {}),
            semPrevisao: parcela.semPrevisao,
            ...(!parcela.semPrevisao &&
            (parcela.vencimento || form.dataPrevistaRecebimento)
              ? {
                  vencimento:
                    parcela.vencimento ||
                    vencimentoPadraoParcela(
                      form.dataPrevistaRecebimento,
                      index,
                    ),
                }
              : {}),
          })),
        }
      : {
          quantidadeParcelas: 1,
          parcelas: [{ percentual: 100 }],
        };

  function setField<K extends keyof ComissaoFormState>(
    key: K,
    value: ComissaoFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (mode === "create" && !isAvulsa && !form.documentacaoId) {
      toast.error("Selecione uma venda elegível.");
      return;
    }
    if (isAvulsa) {
      if (form.clienteNome.trim().length < 2) {
        toast.error("Informe o nome do cliente.");
        return;
      }
      if (!form.dataVenda) {
        toast.error("Informe a data da venda.");
        return;
      }
      if (!avulsoVgv || avulsoVgv <= 0) {
        toast.error("Informe o valor da venda.");
        return;
      }
      if (!form.corretorId) {
        toast.error("Selecione o corretor.");
        return;
      }
    }
    const gruposPercentuais =
      quantidadeParcelas > 1
        ? parcelasAtivas.map((parcela) => {
            const grupo = percentuaisDaParcela(parcela, isSolo);
            return rateioAtivo
              ? {
                  ...grupo,
                  percentualCorretor: percentages.percentualCorretor,
                  percentualGerente: percentages.percentualGerente,
                }
              : grupo;
          })
        : [percentages];
    for (const [index, grupo] of gruposPercentuais.entries()) {
      const prefixo = quantidadeParcelas > 1 ? `Parcela ${index + 1}: ` : "";
      if (grupo.percentualImobiliaria <= 0) {
        toast.error(
          `${prefixo}${
            isSolo
              ? "Informe o percentual de comissão sobre o VGV."
              : "Informe o percentual da imobiliária."
          }`,
        );
        return;
      }
      if (
        Object.values(grupo).some(
          (value) => !Number.isFinite(value) || value < 0 || value > 100,
        )
      ) {
        toast.error(`${prefixo}Os percentuais devem estar entre 0 e 100.`);
        return;
      }
      const somaGrupo = isSolo
        ? grupo.percentualCorretor + grupo.percentualCaixa
        : grupo.percentualCorretor +
          grupo.percentualGerente +
          grupo.percentualCaixa +
          grupo.percentualSocios;
      if (Math.abs(somaGrupo - 100) > 0.001) {
        toast.error(
          `${prefixo}${
            isSolo
              ? "Caixa e uso pessoal devem somar 100%."
              : "Corretor, gerente, caixa e sócios devem somar 100%."
          }`,
        );
        return;
      }
    }
    if (
      [
        premiacaoPerc.corretor,
        premiacaoPerc.imposto,
        premiacaoPerc.imobiliaria,
        premiacaoPerc.gerente,
      ].some((value) => !Number.isFinite(value) || value < 0 || value > 100)
    ) {
      toast.error("Os percentuais da premiação devem estar entre 0 e 100.");
      return;
    }
    if (premiacaoValor < 0) {
      toast.error("O valor da premiação não pode ser negativo.");
      return;
    }
    if (premiacaoValor > 0 && Math.abs(premiacaoSplitTotal - 100) > 0.001) {
      toast.error(
        isSolo
          ? "Uso pessoal, tributos e caixa da premiação devem somar 100%."
          : "Corretor, imposto, imobiliária e gerente da premiação devem somar 100%.",
      );
      return;
    }
    setSaving(true);
    try {
      let notaId = notaFiscalId;
      if (notaArquivo) {
        const selecionada = notas.find((nota) => nota.id === notaFiscalId);
        if (!selecionada && !notaNumero.trim()) {
          toast.error("Informe o número da NF para anexar o arquivo.");
          setSaving(false);
          return;
        }
        const dadosNota = dadosNotaDoLancamento();
        const salva = await saveNotaFiscal(
          selecionada
            ? {
                ...selecionada,
                numero: notaNumero.trim() || selecionada.numero,
                file: notaArquivo,
              }
            : {
                ...dadosNota,
                numero: notaNumero.trim(),
                file: notaArquivo,
              },
          selecionada?.id,
        );
        notaId = salva.id;
      }
      const fatiasPayload = rateioAtivo
        ? participantesRateio.map((item) => ({
            userId: item.userId,
            papel: (item.papel === "gerente" ? "gerente" : "corretor") as
              | "corretor"
              | "gerente",
            percentual: numberValue(fatiasForm[item.userId]),
          }))
        : undefined;
      const participantesPayload =
        participantesVenda.length > 0
          ? participantesVenda.map((item) => ({
              userId: item.userId,
              papel: (item.papel === "gerente" ? "gerente" : "corretor") as
                | "corretor"
                | "gerente",
              percentualVgv: Number(item.percentualVgv),
            }))
          : undefined;
      const created = mode === "create";
      const avulsaPayload = {
        clienteNome: form.clienteNome.trim(),
        vgv: Math.round(avulsoVgv),
        dataVenda: form.dataVenda,
        corretorId: form.corretorId,
        ...(form.construtoraId ? { construtoraId: form.construtoraId } : {}),
        ...(form.empreendimentoId
          ? { empreendimentoId: form.empreendimentoId }
          : {}),
        ...previsaoPayload(form),
        ...percentages,
        ...premiacaoPayload,
        ...parcelasPayload,
      };
      const observacao = form.observacao.trim();
      const saved =
        mode === "edit" && editing
          ? await updateComissao(editing.id, {
              ...percentages,
              ...premiacaoPayload,
              ...parcelasPayload,
              ...previsaoPayload(form),
              status: form.status,
              observacao,
              notaFiscalId: notaId || null,
              ...(fatiasPayload ? { fatias: fatiasPayload } : {}),
              ...(participantesPayload
                ? { participantes: participantesPayload }
                : {}),
            })
          : isAvulsa
            ? via === "titulo"
              ? (
                  await createTituloComissaoAvulsa({
                    ...avulsaPayload,
                    observacao,
                    registrarDocumentacao,
                    ...(notaId ? { notaFiscalId: notaId } : {}),
                  })
                ).comissao
              : await createComissaoComVendaAvulsa({
                  ...avulsaPayload,
                  observacao,
                  registrarDocumentacao,
                  ...(notaId ? { notaFiscalId: notaId } : {}),
                })
            : via === "titulo"
              ? (
                  await createTituloComissao({
                    documentacaoId: form.documentacaoId,
                    ...previsaoPayload(form),
                    ...percentages,
                    ...premiacaoPayload,
                    ...parcelasPayload,
                    observacao,
                    ...(notaId ? { notaFiscalId: notaId } : {}),
                    ...(fatiasPayload ? { fatias: fatiasPayload } : {}),
                    ...(participantesPayload
                      ? { participantes: participantesPayload }
                      : {}),
                  })
                ).comissao
              : await createComissao({
                  documentacaoId: form.documentacaoId,
                  ...previsaoPayload(form),
                  ...percentages,
                  ...premiacaoPayload,
                  ...parcelasPayload,
                  observacao,
                  ...(notaId ? { notaFiscalId: notaId } : {}),
                  ...(fatiasPayload ? { fatias: fatiasPayload } : {}),
                  ...(participantesPayload
                    ? { participantes: participantesPayload }
                    : {}),
                });
      if (comprovante) {
        try {
          await uploadArquivo({
            file: comprovante,
            entityType: "financeiro_comissao",
            entityId: saved.id,
            nome: comprovante.name.replace(/\.[^.]+$/, "") || "Comprovante",
            categoria: "outro",
            tagIds: [],
          });
        } catch (err) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "A comissão foi salva, mas o comprovante não foi anexado.",
          );
        }
      }
      onOpenChange(false);
      toast.success(
        created
          ? isAvulsa
            ? registrarDocumentacao
              ? "Comissão lançada e venda registrada na documentação."
              : "Comissão lançada."
            : createSuccessMessage
          : "Comissão atualizada.",
      );
      onSaved?.(saved, { created });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar a comissão.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormDialogShell
      open={open}
      onOpenChange={onOpenChange}
      icon={<Percent className="size-5" />}
      title={mode === "create" ? "Lançar comissão" : "Editar comissão"}
      description={
        mode === "create"
          ? "Use uma venda já cadastrada ou lance um cliente que ainda não está no sistema."
          : "Defina a data prevista de recebimento e os percentuais antes de salvar."
      }
      footer={
        <FormDialogActions>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              passo === 0 ? onOpenChange(false) : setPasso((atual) => atual - 1)
            }
            disabled={saving}
          >
            {passo === 0 ? "Cancelar" : "Voltar"}
          </Button>
          {passo < 1 ? (
            <Button
              type="button"
              className={BRAND_GRADIENT_BTN}
              style={BRAND_GRADIENT_STYLE}
              onClick={() => {
                setForm((current) =>
                  recebimentoSemPrevisao(current)
                    ? {
                        ...current,
                        semPrevisao: true,
                        dataPrevistaRecebimento: "",
                      }
                    : current,
                );
                setPasso((atual) => atual + 1);
              }}
            >
              Próximo
              <ArrowRight className="ml-1.5 size-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              form="commission-form"
              className={BRAND_GRADIENT_BTN}
              style={BRAND_GRADIENT_STYLE}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              Salvar comissão
            </Button>
          )}
        </FormDialogActions>
      }
    >
      <form
        id="commission-form"
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <FormDialogBody className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5">
          <div className="space-y-4">
            <PassosLancamento
              passo={passo}
              onChange={(proximo) => {
                if (proximo === 1) {
                  setForm((current) =>
                    recebimentoSemPrevisao(current)
                      ? {
                          ...current,
                          semPrevisao: true,
                          dataPrevistaRecebimento: "",
                        }
                      : current,
                  );
                }
                setPasso(proximo);
              }}
            />
            {passo === 0 && mode === "create" && (
              <FormSection
                title="Origem da venda"
                icon={<Home className="size-4 text-[#079ED4]" />}
                description="Informe como a venda foi gerada."
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant={
                      form.origemVenda === "existente" ? "default" : "outline"
                    }
                    onClick={() => setField("origemVenda", "existente")}
                  >
                    Venda existente
                  </Button>
                  <Button
                    type="button"
                    variant={
                      form.origemVenda === "avulsa" ? "default" : "outline"
                    }
                    onClick={() => setField("origemVenda", "avulsa")}
                  >
                    Cliente não cadastrado
                  </Button>
                </div>

                {form.origemVenda === "existente" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label>Venda</Label>
                      <span className="text-xs text-muted-foreground">
                        {loadingSales
                          ? "Carregando…"
                          : `${eligibleSales.length} elegível(is)`}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Todas as vendas ficam disponíveis e podem receber mais de
                      um lançamento de comissão.
                    </p>
                    <Popover
                      open={salePickerOpen}
                      onOpenChange={setSalePickerOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "h-auto min-h-10 w-full justify-between py-2 font-normal",
                            selectedSale &&
                              vendaMaisDeUmaParte(selectedSale) &&
                              "border-violet-400/40 bg-violet-500/10 hover:bg-violet-500/15 dark:border-violet-400/35 dark:bg-violet-400/[0.12] dark:hover:bg-violet-400/[0.18]",
                          )}
                          disabled={loadingSales}
                        >
                          {loadingSales ? (
                            "Carregando vendas…"
                          ) : selectedSale ? (
                            <span className="min-w-0 flex-1 text-left">
                              <span className="block truncate font-medium">
                                {relationName(selectedSale.cliente)}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {relationName(selectedSale.empreendimento)} ·{" "}
                                {nomesCorretoresDaVenda(selectedSale)} ·{" "}
                                {formatDate(selectedSale.dataVenda)} ·{" "}
                                {brl(numberValue(selectedSale.vgv))}
                              </span>
                            </span>
                          ) : (
                            "Selecione uma venda"
                          )}
                          {loadingSales ? (
                            <Loader2 className="size-4 shrink-0 animate-spin" />
                          ) : (
                            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-(--radix-popover-trigger-width) p-0"
                        align="start"
                      >
                        <Command>
                          <CommandInput placeholder="Buscar cliente, corretor ou empreendimento…" />
                          <CommandList className="max-h-72">
                            <CommandEmpty>Nenhuma venda elegível.</CommandEmpty>
                            <CommandGroup>
                              {eligibleSales.map((sale) => {
                                const compartilhada = vendaMaisDeUmaParte(sale);
                                const corretores = nomesCorretoresDaVenda(sale);
                                return (
                                <CommandItem
                                  key={sale.documentacaoId}
                                  value={`${relationName(sale.cliente)} ${relationName(sale.empreendimento)} ${corretores} ${formatDate(sale.dataVenda)} ${sale.documentacaoId}`}
                                  className={
                                    compartilhada
                                      ? "bg-violet-500/10 data-[selected=true]:bg-violet-500/15 dark:bg-violet-400/[0.12] dark:data-[selected=true]:bg-violet-400/[0.18]"
                                      : undefined
                                  }
                                  title={
                                    compartilhada
                                      ? "Venda com mais de uma parte"
                                      : undefined
                                  }
                                  onSelect={() => {
                                    setField(
                                      "documentacaoId",
                                      sale.documentacaoId,
                                    );
                                    setSalePickerOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "size-4 shrink-0",
                                      form.documentacaoId ===
                                        sale.documentacaoId
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                      {relationName(sale.cliente)}
                                      {sale.origem === "usado"
                                        ? " · Usado"
                                        : ""}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                      {relationName(sale.empreendimento)} ·{" "}
                                      {corretores}
                                    </p>
                                    <p className="truncate text-xs tabular-nums text-muted-foreground">
                                      {formatDate(sale.dataVenda)} ·{" "}
                                      {brl(numberValue(sale.vgv))}
                                    </p>
                                  </div>
                                </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3 rounded-md border bg-muted/30 px-3 py-2.5 sm:col-span-2">
                      <Checkbox
                        id="comissao-registrar-documentacao"
                        checked={registrarDocumentacao}
                        onCheckedChange={(checked) => {
                          const next = checked === true;
                          setRegistrarDocumentacao(next);
                          writeRegistrarDocumentacao(next);
                        }}
                      />
                      <div className="space-y-1">
                        <Label
                          htmlFor="comissao-registrar-documentacao"
                          className="cursor-pointer font-medium"
                        >
                          Registrar na documentação
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Desligado por padrão. Ligado, a venda entra em
                          Documentação e a escolha permanece até você desmarcar.
                          {loadingCatalogs ? " Carregando cadastros…" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="comissao-cliente-nome">
                        Nome do cliente
                      </Label>
                      <Input
                        id="comissao-cliente-nome"
                        value={form.clienteNome}
                        onChange={(event) =>
                          setField("clienteNome", event.target.value)
                        }
                        required={isAvulsa}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="comissao-vgv">Valor da venda (VGV)</Label>
                      <Input
                        id="comissao-vgv"
                        inputMode="decimal"
                        value={form.vgv}
                        onChange={(event) =>
                          setField("vgv", maskMoneyInput(event.target.value))
                        }
                        placeholder="0,00"
                        required={isAvulsa}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="comissao-data-venda">Data da venda</Label>
                      <Input
                        id="comissao-data-venda"
                        type="date"
                        value={form.dataVenda}
                        onChange={(event) =>
                          setField("dataVenda", event.target.value)
                        }
                        required={isAvulsa}
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Corretor</Label>
                      {isSolo ? (
                        <p className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
                          {session?.name?.trim() || "Você"}
                        </p>
                      ) : (
                        <IdSearchSelect
                          value={form.corretorId}
                          options={corretores.map((item) => ({
                            id: item.id,
                            label: corretorLabel(item),
                          }))}
                          onChange={(id) => {
                            const pessoa = corretores.find(
                              (item) => item.id === id,
                            );
                            setForm((current) => ({
                              ...current,
                              corretorId: id,
                              ...(pessoa?.comissaoPercentual != null
                                ? {
                                    percentualCorretor: String(
                                      Number(pessoa.comissaoPercentual),
                                    ),
                                  }
                                : {}),
                              ...(pessoa?.gerente?.comissaoPercentual != null
                                ? {
                                    percentualGerente: String(
                                      Number(pessoa.gerente.comissaoPercentual),
                                    ),
                                  }
                                : {}),
                              parcelasComissao: current.parcelasComissao.map(
                                (parcela) => ({
                                  ...parcela,
                                  ...(pessoa?.comissaoPercentual != null
                                    ? {
                                        percentualCorretor: String(
                                          Number(pessoa.comissaoPercentual),
                                        ),
                                      }
                                    : {}),
                                  ...(pessoa?.gerente?.comissaoPercentual !=
                                  null
                                    ? {
                                        percentualGerente: String(
                                          Number(
                                            pessoa.gerente.comissaoPercentual,
                                          ),
                                        ),
                                      }
                                    : {}),
                                }),
                              ),
                            }));
                          }}
                          placeholder="Selecione o corretor"
                          searchPlaceholder="Pesquisar corretor…"
                          emptyLabel="Nenhum corretor cadastrado"
                          allowNone={false}
                          disabled={loadingCatalogs}
                        />
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Construtora</Label>
                      <IdSearchSelect
                        value={form.construtoraId}
                        options={construtoras.map((item) => ({
                          id: item.id,
                          label: item.nome,
                        }))}
                        onChange={(id) => {
                          setForm((current) => ({
                            ...current,
                            construtoraId: id,
                            empreendimentoId: "",
                          }));
                        }}
                        placeholder="Opcional"
                        searchPlaceholder="Pesquisar construtora…"
                        emptyLabel="Nenhuma construtora cadastrada"
                        disabled={loadingCatalogs}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Empreendimento</Label>
                      <IdSearchSelect
                        value={form.empreendimentoId}
                        options={filteredEmpreendimentos.map((item) => ({
                          id: item.id,
                          label: item.nome,
                          keywords: item.cidade ?? "",
                        }))}
                        onChange={(id) => {
                          const selected = empreendimentos.find(
                            (item) => item.id === id,
                          );
                          setForm((current) => ({
                            ...current,
                            empreendimentoId: id,
                            construtoraId:
                              current.construtoraId ||
                              selected?.construtoraId ||
                              "",
                          }));
                        }}
                        placeholder="Opcional"
                        searchPlaceholder="Pesquisar empreendimento…"
                        emptyLabel="Nenhum empreendimento cadastrado"
                        disabled={loadingCatalogs}
                      />
                    </div>
                  </div>
                )}
              </FormSection>
            )}

            {passo === 0 && !isAvulsa && saleSummary && (
              <FormSection title="Resumo da venda">
                <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <Summary
                    label="Cliente"
                    value={relationName(saleSummary.cliente)}
                  />
                  <Summary
                    label="Empreendimento"
                    value={relationName(saleSummary.empreendimento)}
                  />
                  {!isSolo ? (
                    <Summary
                      label="Corretores"
                      value={nomesCorretoresDaVenda(saleSummary)}
                    />
                  ) : null}
                  {!isSolo ? (
                    <Summary
                      label="Gerente"
                      value={relationName(saleSummary.gerente)}
                    />
                  ) : null}
                  <Summary
                    label="Data da venda"
                    value={formatDate(saleSummary.dataVenda)}
                  />
                  <Summary
                    label="VGV"
                    value={brl(numberValue(saleSummary.vgv))}
                  />
                </div>
              </FormSection>
            )}

            {passo === 1 && (
              <FormSection
                title="Recebimento"
                icon={<CalendarDays className="size-4 text-[#079ED4]" />}
              >
                <div className="flex flex-wrap items-end gap-3">
                  <div className="max-w-xs space-y-2">
                    <Label htmlFor="comissao-data-prevista">
                      Data prevista de recebimento
                    </Label>
                    <Input
                      id="comissao-data-prevista"
                      type="date"
                      value={
                        semPrevisaoRecebimento
                          ? ""
                          : form.dataPrevistaRecebimento
                      }
                      disabled={semPrevisaoRecebimento}
                      onChange={(event) =>
                        setForm((current) =>
                          aplicarSemPrevisaoNoRecebimento(
                            {
                              ...current,
                              dataPrevistaRecebimento: event.target.value,
                            },
                            false,
                          ),
                        )
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant={semPrevisaoRecebimento ? "default" : "outline"}
                    onClick={() =>
                      setForm((current) =>
                        aplicarSemPrevisaoNoRecebimento(
                          current,
                          !recebimentoSemPrevisao(current),
                        ),
                      )
                    }
                  >
                    Sem previsão
                  </Button>
                </div>
                {semPrevisaoRecebimento ? (
                  <p className="text-xs text-muted-foreground">
                    Esta comissão fica sem data prevista e entra no card
                    Comissão sem previsão.
                  </p>
                ) : null}
                <ComprovanteDropzone
                  file={comprovante}
                  onChange={setComprovante}
                />
              </FormSection>
            )}

            {passo === 1 && (
              <FormSection
                title="Nota fiscal"
                icon={<FileText className="size-4 text-[#079ED4]" />}
              >
                <p className="text-xs text-muted-foreground">
                  Opcional. Anexe um arquivo para criar a NF ou escolha uma já
                  cadastrada.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Número da NF do arquivo</Label>
                    <Input
                      value={notaNumero}
                      onChange={(event) => setNotaNumero(event.target.value)}
                      placeholder="Obrigatório só se enviar arquivo"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Arquivo</Label>
                    <ArquivoNotaField
                      file={notaArquivo}
                      onChange={setNotaArquivo}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Selecionar NF cadastrada</Label>
                  <IdSearchSelect
                    value={notaFiscalId}
                    onChange={setNotaFiscalId}
                    placeholder="Sem NF vinculada"
                    noneLabel="Sem NF vinculada"
                    emptyLabel="Nenhuma NF cadastrada"
                    searchPlaceholder="Cliente, VGV, corretor, construtora, empreendimento, torre ou número"
                    options={notas.map((nota) => ({
                      id: nota.id,
                      label: `NF ${nota.numero}${nota.cliente ? ` · ${nota.cliente}` : ""}`,
                      hint: [nota.empreendimento, nota.torreBloco]
                        .filter(Boolean)
                        .join(" · "),
                      keywords: [
                        nota.numero,
                        nota.cliente,
                        nota.corretor,
                        nota.construtora,
                        nota.empreendimento,
                        nota.torreBloco,
                        nota.vgv ?? "",
                        nota.vgv == null ? "" : brl(nota.vgv),
                      ].join(" "),
                    }))}
                  />
                </div>
              </FormSection>
            )}

            {passo === 1 && (
              <FormSection title="Observação">
                <div className="space-y-2">
                  <Label htmlFor="comissao-observacao">Observação</Label>
                  <Textarea
                    id="comissao-observacao"
                    value={form.observacao}
                    onChange={(event) =>
                      setField("observacao", event.target.value.slice(0, 2000))
                    }
                    placeholder="Notas internas sobre este lançamento (opcional)"
                    rows={3}
                  />
                </div>
              </FormSection>
            )}

            {passo === 0 && (
              <FormSection
                title="Comissão"
                icon={<Percent className="size-4 text-[#079ED4]" />}
                description="Imobiliária sobre o VGV, depois ISS, depois tributos. A líquida é rateada abaixo."
                action={
                  <div className="flex items-end gap-3">
                    <div className="w-36 space-y-1.5">
                      <Label htmlFor="comissao-quantidade-parcelas">
                        Quantidade de parcelas
                      </Label>
                      <Input
                        id="comissao-quantidade-parcelas"
                        type="number"
                        min={1}
                        max={MAX_PARCELAS_COMISSAO}
                        step={1}
                        value={form.quantidadeParcelas}
                        onChange={(event) => {
                          const quantidade = quantidadeParcelasNumero(
                            event.target.value,
                          );
                          setForm((current) => {
                            const origem = parcelaComissaoVazia(current);
                            const parcelasBase = Array.from(
                              { length: quantidade },
                              (_, index) =>
                                current.parcelasComissao[index] ?? origem,
                            );
                            const total = numberValue(
                              current.percentualComissao,
                            );
                            const parcelas =
                              quantidade > 1 && total > 0
                                ? aplicarPercentualComissaoNasParcelas(
                                    parcelasBase,
                                    total,
                                    quantidade,
                                  )
                                : parcelasBase;
                            const primeira = parcelas[0] ?? origem;
                            const parcelasComData = parcelas.map(
                              (parcela, index) =>
                                parcela.semPrevisao || parcela.vencimento
                                  ? parcela
                                  : {
                                      ...parcela,
                                      vencimento: vencimentoPadraoParcela(
                                        current.dataPrevistaRecebimento,
                                        index,
                                      ),
                                    },
                            );
                            return {
                              ...current,
                              quantidadeParcelas: event.target.value,
                              parcelasComissao: parcelasComData,
                              ...(quantidade === 1 ? primeira : {}),
                            };
                          });
                        }}
                      />
                    </div>
                    {quantidadeParcelas > 1 ? (
                      <div className="w-52 space-y-1.5">
                        <Label htmlFor="comissao-percentual-total">
                          Percentual da comissão
                        </Label>
                        <div className="relative">
                          <Input
                            id="comissao-percentual-total"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={form.percentualComissao}
                            onChange={(event) => {
                              const percentualComissao = event.target.value;
                              const total = numberValue(percentualComissao);
                              setForm((current) => ({
                                ...current,
                                percentualComissao,
                                parcelasComissao:
                                  total > 0
                                    ? aplicarPercentualComissaoNasParcelas(
                                        current.parcelasComissao,
                                        total,
                                        quantidadeParcelas,
                                      )
                                    : current.parcelasComissao,
                              }));
                            }}
                            className="pr-8"
                            placeholder="0"
                          />
                          <Percent className="absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
                        </div>
                      </div>
                    ) : null}
                  </div>
                }
              >
                {quantidadeParcelas > 1 ? (
                  <div className="space-y-5">
                    {parcelasAtivas.map((parcela, index) => {
                      const grupo = percentuaisDaParcela(parcela, isSolo);
                      const somaGrupo = isSolo
                        ? grupo.percentualCorretor + grupo.percentualCaixa
                        : (rateioAtivo
                            ? percentages.percentualCorretor
                            : grupo.percentualCorretor) +
                          (rateioAtivo
                            ? percentages.percentualGerente
                            : grupo.percentualGerente) +
                          grupo.percentualCaixa +
                          grupo.percentualSocios;
                      return (
                        <div
                          key={`comissao-parcela-${index + 1}`}
                          className={cn(
                            "space-y-3",
                            index > 0 && "border-t border-[#E2E8EC] pt-5",
                          )}
                        >
                          <p className="text-sm font-medium">
                            Parcela {index + 1}
                          </p>
                          <div className="flex flex-wrap items-end gap-3">
                            <div className="max-w-xs space-y-1.5">
                              <Label
                                htmlFor={`comissao-parcela-vencimento-${index + 1}`}
                              >
                                Vencimento
                              </Label>
                              <Input
                                id={`comissao-parcela-vencimento-${index + 1}`}
                                type="date"
                                disabled={parcela.semPrevisao}
                                value={
                                  parcela.semPrevisao
                                    ? ""
                                    : parcela.vencimento ||
                                      vencimentoPadraoParcela(
                                        form.dataPrevistaRecebimento,
                                        index,
                                      )
                                }
                                onChange={(event) =>
                                  setForm((current) => ({
                                    ...current,
                                    parcelasComissao: Array.from(
                                      { length: quantidadeParcelas },
                                      (_, itemIndex) => {
                                        const atual =
                                          current.parcelasComissao[itemIndex] ??
                                          parcelaComissaoVazia(current);
                                        return itemIndex === index
                                          ? {
                                              ...atual,
                                              vencimento: event.target.value,
                                              semPrevisao: false,
                                            }
                                          : atual;
                                      },
                                    ),
                                  }))
                                }
                              />
                            </div>
                            <label className="flex h-10 items-center gap-2 text-sm">
                              <Checkbox
                                checked={parcela.semPrevisao}
                                onCheckedChange={(checked) =>
                                  setForm((current) => {
                                    const semPrevisao = checked === true;
                                    const parcelasComissao = Array.from(
                                      { length: quantidadeParcelas },
                                      (_, itemIndex) => {
                                        const atual =
                                          current.parcelasComissao[itemIndex] ??
                                          parcelaComissaoVazia(current);
                                        return itemIndex === index
                                          ? {
                                              ...atual,
                                              semPrevisao,
                                              vencimento: semPrevisao
                                                ? ""
                                                : atual.vencimento ||
                                                  vencimentoPadraoParcela(
                                                    current.dataPrevistaRecebimento,
                                                    itemIndex,
                                                  ),
                                            }
                                          : atual;
                                      },
                                    );
                                    const todasSemPrevisao =
                                      parcelasComissao.every(
                                        (item) => item.semPrevisao,
                                      );
                                    const primeiraData = parcelasComissao.find(
                                      (item) =>
                                        !item.semPrevisao && item.vencimento,
                                    )?.vencimento;
                                    return {
                                      ...current,
                                      parcelasComissao,
                                      semPrevisao: todasSemPrevisao,
                                      dataPrevistaRecebimento: todasSemPrevisao
                                        ? ""
                                        : primeiraData ||
                                          current.dataPrevistaRecebimento,
                                    };
                                  })
                                }
                              />
                              Sem previsão
                            </label>
                          </div>
                          <CamposPercentuaisComissao
                            isSolo={isSolo}
                            values={parcela}
                            splitTotal={somaGrupo}
                            rateio={
                              rateioAtivo
                                ? {
                                    participantes: participantesRateio,
                                    fatias: fatiasForm,
                                    onFatia: (userId, value) =>
                                      setFatiasForm((current) => ({
                                        ...current,
                                        [userId]: value,
                                      })),
                                  }
                                : undefined
                            }
                            onChange={(campo, value) =>
                              setForm((current) => ({
                                ...current,
                                parcelasComissao: Array.from(
                                  { length: quantidadeParcelas },
                                  (_, itemIndex) => {
                                    const atual =
                                      current.parcelasComissao[itemIndex] ??
                                      parcelaComissaoVazia(current);
                                    const devePreencher =
                                      itemIndex === index ||
                                      (index === 0 && itemIndex > 0);
                                    return devePreencher
                                      ? { ...atual, [campo]: value }
                                      : atual;
                                  },
                                ),
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                    {rateioAtivo ? (
                      <p className="text-xs text-muted-foreground">
                        O percentual de cada pessoa vale para todas as parcelas.
                      </p>
                    ) : null}
                  </div>
                ) : isSolo ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <PercentField
                        label="Comissão (% sobre o VGV)"
                        value={form.percentualImobiliaria}
                        onChange={(value) =>
                          setField("percentualImobiliaria", value)
                        }
                      />
                      <PercentField
                        label="ISS"
                        value={form.percentualIss}
                        onChange={(value) => setField("percentualIss", value)}
                      />
                      <PercentField
                        label="Tributos"
                        value={form.percentualTributos}
                        onChange={(value) =>
                          setField("percentualTributos", value)
                        }
                      />
                      <PercentField
                        label="Caixa"
                        value={form.percentualCaixa}
                        onChange={(value) => setField("percentualCaixa", value)}
                      />
                      <PercentField
                        label="Uso pessoal"
                        value={form.percentualCorretor}
                        onChange={(value) =>
                          setField("percentualCorretor", value)
                        }
                      />
                    </div>
                    <p
                      className={cn(
                        "text-xs",
                        Math.abs(splitTotal - 100) < 0.001
                          ? "text-emerald-600"
                          : "text-destructive",
                      )}
                    >
                      Caixa + uso pessoal: {splitTotal.toLocaleString("pt-BR")}%
                      (deve somar 100% da líquida)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <PercentField
                        label="Imobiliária"
                        value={form.percentualImobiliaria}
                        onChange={(value) =>
                          setField("percentualImobiliaria", value)
                        }
                      />
                      <PercentField
                        label="ISS"
                        value={form.percentualIss}
                        onChange={(value) => setField("percentualIss", value)}
                      />
                      <PercentField
                        label="Tributos"
                        value={form.percentualTributos}
                        onChange={(value) =>
                          setField("percentualTributos", value)
                        }
                      />
                    </div>
                    {rateioAtivo ? (
                      <div className="space-y-4">
                        {agruparParticipantesPorEquipe(participantesRateio).map(
                          (bloco, index) => (
                            <div
                              key={bloco.chave}
                              className="space-y-3 rounded-lg border p-3"
                            >
                              <p className="text-sm font-medium">
                                Equipe {index + 1}
                                {bloco.equipe ? ` · ${bloco.equipe}` : ""}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {bloco.corretores
                                  .map((item) => item.nome)
                                  .join(", ") || "Sem corretor"}
                                {" · "}
                                {bloco.gerentes
                                  .map((item) => item.nome)
                                  .join(", ") || "Sem gerente"}
                              </p>
                              <div className="grid gap-4 sm:grid-cols-2">
                                {bloco.corretores.map((item) => (
                                  <PercentField
                                    key={item.userId}
                                    label={`Corretor · ${item.nome}`}
                                    value={fatiasForm[item.userId] ?? ""}
                                    onChange={(value) =>
                                      setFatiasForm((current) => ({
                                        ...current,
                                        [item.userId]: value,
                                      }))
                                    }
                                  />
                                ))}
                                {bloco.gerentes.map((item) => (
                                  <PercentField
                                    key={item.userId}
                                    label={`Gerente · ${item.nome}`}
                                    value={fatiasForm[item.userId] ?? ""}
                                    onChange={(value) =>
                                      setFatiasForm((current) => ({
                                        ...current,
                                        [item.userId]: value,
                                      }))
                                    }
                                  />
                                ))}
                              </div>
                            </div>
                          ),
                        )}
                        <div className="grid gap-4 sm:grid-cols-2">
                          <PercentField
                            label="Caixa"
                            value={form.percentualCaixa}
                            onChange={(value) =>
                              setField("percentualCaixa", value)
                            }
                          />
                          <PercentField
                            label="Sócios"
                            value={form.percentualSocios}
                            onChange={(value) =>
                              setField("percentualSocios", value)
                            }
                          />
                        </div>
                      </div>
                    ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <PercentField
                        label="Corretor"
                        value={form.percentualCorretor}
                        onChange={(value) =>
                          setField("percentualCorretor", value)
                        }
                      />
                      <PercentField
                        label="Gerente"
                        value={form.percentualGerente}
                        onChange={(value) =>
                          setField("percentualGerente", value)
                        }
                      />
                      <PercentField
                        label="Caixa"
                        value={form.percentualCaixa}
                        onChange={(value) => setField("percentualCaixa", value)}
                      />
                      <PercentField
                        label="Sócios"
                        value={form.percentualSocios}
                        onChange={(value) =>
                          setField("percentualSocios", value)
                        }
                      />
                    </div>
                    )}
                    <p
                      className={cn(
                        "text-xs",
                        Math.abs(splitTotal - 100) < 0.001
                          ? "text-emerald-600"
                          : "text-destructive",
                      )}
                    >
                      Corretor + gerente + caixa + sócios:{" "}
                      {splitTotal.toLocaleString("pt-BR")}% (deve somar 100%)
                    </p>
                  </>
                )}
                {mode === "edit" && (
                  <div className="max-w-xs space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(value) =>
                        setField("status", value as ComissaoStatus)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </FormSection>
            )}

            {passo === 0 && (
              <FormSection
                title="Premiação"
                icon={<Trophy className="size-4 text-[#079ED4]" />}
                description="Opcional. Não entra no rateio de 100% da líquida."
              >
                <button
                  type="button"
                  className={cn(
                    "relative h-6 w-11 rounded-full transition",
                    premiacaoAberta ? "bg-[#079ED4]" : "bg-[#E2E8EC]",
                  )}
                  aria-pressed={premiacaoAberta}
                  onClick={() => setPremiacaoAberta((atual) => !atual)}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-5 rounded-full bg-white shadow transition",
                      premiacaoAberta ? "left-5" : "left-0.5",
                    )}
                  />
                </button>
                {premiacaoAberta && (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {isSolo
                        ? "Valor à parte da comissão. Uso pessoal, tributos e caixa incidem sobre o valor total e devem somar 100%."
                        : "Valor à parte da comissão. Corretor, imposto, imobiliária e gerente incidem sobre o valor total e devem somar 100%. Não entra no rateio da líquida."}
                    </p>
                    <div className="max-w-xs space-y-2">
                      <Label htmlFor="comissao-premiacao">
                        Valor total da premiação
                      </Label>
                      <Input
                        id="comissao-premiacao"
                        inputMode="decimal"
                        value={form.valorPremiacao}
                        onChange={(event) =>
                          setField(
                            "valorPremiacao",
                            maskMoneyInput(event.target.value),
                          )
                        }
                        placeholder="0,00"
                      />
                    </div>
                    {isSolo ? (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <PercentField
                          label="Uso pessoal"
                          value={form.percentualPremiacaoCorretor}
                          onChange={(value) =>
                            setField("percentualPremiacaoCorretor", value)
                          }
                          required={false}
                        />
                        <PercentField
                          label="Tributos"
                          value={form.percentualPremiacaoImposto}
                          onChange={(value) =>
                            setField("percentualPremiacaoImposto", value)
                          }
                          required={false}
                        />
                        <PercentField
                          label="Caixa"
                          value={form.percentualPremiacaoImobiliaria}
                          onChange={(value) =>
                            setField("percentualPremiacaoImobiliaria", value)
                          }
                          required={false}
                        />
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <PercentField
                          label="Corretor"
                          value={form.percentualPremiacaoCorretor}
                          onChange={(value) =>
                            setField("percentualPremiacaoCorretor", value)
                          }
                          required={false}
                        />
                        <PercentField
                          label="Imposto (%)"
                          value={form.percentualPremiacaoImposto}
                          onChange={(value) =>
                            setField("percentualPremiacaoImposto", value)
                          }
                          required={false}
                        />
                        <PercentField
                          label="Imobiliária"
                          value={form.percentualPremiacaoImobiliaria}
                          onChange={(value) =>
                            setField("percentualPremiacaoImobiliaria", value)
                          }
                          required={false}
                        />
                        <PercentField
                          label="Gerente"
                          value={form.percentualPremiacaoGerente}
                          onChange={(value) =>
                            setField("percentualPremiacaoGerente", value)
                          }
                          required={false}
                        />
                      </div>
                    )}
                    {premiacaoValor > 0 && (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Summary
                          label={isSolo ? "Uso pessoal" : "Corretor"}
                          value={brl(premiacaoPreview.corretor)}
                        />
                        <Summary
                          label={isSolo ? "Tributos" : "Imposto"}
                          value={brl(premiacaoPreview.imposto)}
                        />
                        <Summary
                          label={isSolo ? "Caixa" : "Imobiliária"}
                          value={brl(premiacaoPreview.imobiliaria)}
                        />
                        {!isSolo ? (
                          <Summary
                            label="Gerente"
                            value={brl(premiacaoPreview.gerente)}
                          />
                        ) : null}
                        <Summary
                          label="Valor restante"
                          value={brl(premiacaoPreview.restante)}
                          emphasized
                        />
                      </div>
                    )}
                    {premiacaoValor > 0 ? (
                      <p
                        className={cn(
                          "text-xs",
                          Math.abs(premiacaoSplitTotal - 100) < 0.001
                            ? "text-emerald-600"
                            : "text-destructive",
                        )}
                      >
                        {isSolo
                          ? "Uso pessoal + tributos + caixa: "
                          : "Corretor + imposto + imobiliária + gerente: "}
                        {premiacaoSplitTotal.toLocaleString("pt-BR")}% (deve
                        somar 100%)
                      </p>
                    ) : null}
                  </>
                )}
              </FormSection>
            )}
          </div>

          <ResumoComissaoPainel
            isSolo={isSolo}
            vgv={previewVgv}
            preview={preview}
            pessoas={
              rateioAtivo
                ? participantesRateio.map((item) => ({
                    label: `${item.equipe ? `${item.equipe} · ` : ""}${item.nome}`,
                    pct: numberValue(fatiasForm[item.userId]),
                    valor: (preview.net * numberValue(fatiasForm[item.userId])) / 100,
                  }))
                : undefined
            }
            premiacao={premiacaoValor}
            premiacaoPreview={premiacaoPreview}
            parcelas={
              quantidadeParcelas > 1
                ? previewParcelas.map((parcela, index) => ({
                    numero: index + 1,
                    percentual: parcela.gross,
                    valor: parcela.gross,
                  }))
                : []
            }
          />
        </FormDialogBody>
      </form>
    </FormDialogShell>
  );
}

const COMPROVANTE_ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/gif";

function ComprovanteDropzone({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  return (
    <UploadCard
      icon={<Receipt className="size-4" />}
      title="Comprovante"
      description="Anexe o comprovante do recebimento ou do pagamento."
    >
      <UploadDropzone
        accept={COMPROVANTE_ACCEPT}
        title="Arraste o comprovante ou clique para enviar"
        hint="Pode ser o PIX, TED ou recibo"
        formats="PDF, JPG, PNG, WEBP ou GIF"
        fileName={file?.name}
        fileSize={file?.size}
        onFiles={(files) => onChange(files[0] ?? null)}
        onClear={() => onChange(null)}
      />
    </UploadCard>
  );
}

const PASSOS = ["Origem e comissão", "Recebimento e documentos"] as const;

function PassosLancamento({
  passo,
  onChange,
}: {
  passo: number;
  onChange: (passo: number) => void;
}) {
  return (
    <ol className="flex items-center gap-2 overflow-x-auto pb-1">
      {PASSOS.map((label, index) => {
        const ativo = index === passo;
        const feito = index < passo;
        return (
          <li key={label} className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(index)}
              className="flex items-center gap-2"
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-xs font-semibold",
                  ativo || feito
                    ? "bg-[#079ED4] text-white"
                    : "bg-[#E6EEF2] text-[#5C6B76]",
                )}
              >
                {index + 1}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap text-sm",
                  ativo ? "font-semibold text-[#0B3148]" : "text-[#8B98A3]",
                )}
              >
                {label}
              </span>
            </button>
            {index < PASSOS.length - 1 ? (
              <span className="mx-1 hidden h-px w-8 bg-[#E2E8EC] sm:block" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ResumoComissaoPainel({
  isSolo,
  vgv,
  preview,
  premiacao,
  premiacaoPreview,
  parcelas,
  pessoas,
}: {
  isSolo: boolean;
  vgv: number;
  preview: {
    gross: number;
    iss: number;
    taxes: number;
    net: number;
    broker: number;
    manager: number;
    cash: number;
    partners: number;
  };
  pessoas?: Array<{ label: string; pct: number; valor: number }>;
  premiacao: number;
  parcelas: Array<{ numero: number; percentual: number; valor: number }>;
  premiacaoPreview: {
    corretor: number;
    imposto: number;
    imobiliaria: number;
    gerente: number;
    restante: number;
  };
}) {
  const fatias = [
    ...(pessoas && pessoas.length > 0
      ? pessoas
      : [
          {
            label: isSolo ? "Uso pessoal" : "Corretor",
            valor: preview.broker,
            pct: preview.net ? (preview.broker / preview.net) * 100 : 0,
          },
          ...(!isSolo
            ? [
                {
                  label: "Gerente",
                  valor: preview.manager,
                  pct: preview.net ? (preview.manager / preview.net) * 100 : 0,
                },
              ]
            : []),
        ]),
    {
      label: "Caixa",
      valor: preview.cash,
      pct: preview.net ? (preview.cash / preview.net) * 100 : 0,
    },
    ...(!isSolo
      ? [
          {
            label: "Sócios",
            valor: preview.partners,
            pct: preview.net ? (preview.partners / preview.net) * 100 : 0,
          },
        ]
      : []),
  ];
  return (
    <aside className="space-y-3 lg:sticky lg:top-0">
      <div className="rounded-2xl bg-[#0B3148] p-5 text-white shadow-sm">
        <p className="text-sm font-medium text-white/80">Resumo da comissão</p>
        <p className="mt-3 text-3xl font-semibold tracking-tight">
          {brl(preview.gross)}
        </p>
        <p className="text-xs text-white/60">Comissão bruta</p>
        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          {fatias.map((fatia) => (
            <div
              key={fatia.label}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#079ED4]" />
                {fatia.label}
              </span>
              <span className="text-white/70">
                {fatia.pct.toLocaleString("pt-BR", {
                  maximumFractionDigits: 0,
                })}
                %
              </span>
              <span className="font-medium">{brl(fatia.valor)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F3C98B]/20 px-3 py-2 text-sm text-[#F8E2BC]">
          <span className="inline-flex items-center gap-2">
            <Trophy className="size-4" />
            Premiação
          </span>
          <span>{brl(premiacao)}</span>
        </div>
      </div>
      <div className="rounded-2xl border border-[#E2E8EC] bg-white p-4 text-sm shadow-sm dark:border-white/10 dark:bg-[#1c2430]">
        <p className="mb-3 font-medium text-[#0B3148] dark:text-white">
          Resumo geral
        </p>
        <dl className="space-y-2">
          <LinhaResumo label="Valor da venda" value={brl(vgv)} />
          <LinhaResumo label="ISS" value={brl(preview.iss)} />
          <LinhaResumo label="Tributos" value={brl(preview.taxes)} />
          <LinhaResumo label="Comissão líquida" value={brl(preview.net)} />
          {parcelas.map((parcela) => (
            <LinhaResumo
              key={`resumo-parcela-${parcela.numero}`}
              label={`Parcela ${parcela.numero}`}
              value={brl(parcela.valor)}
            />
          ))}
          <LinhaResumo
            label="Premiação restante"
            value={brl(premiacaoPreview.restante)}
          />
        </dl>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#E7F6FC] px-3 py-3 dark:bg-[#132833]">
          <span className="text-sm font-medium text-[#05749E]">
            Total líquido
          </span>
          <span className="text-lg font-semibold text-[#079ED4]">
            {brl(preview.net)}
          </span>
        </div>
      </div>
    </aside>
  );
}

function LinhaResumo({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[#5C6B76]">{label}</dt>
      <dd className="font-medium text-[#0B3148] dark:text-white">{value}</dd>
    </div>
  );
}

function CamposRateioPessoas({
  participantes,
  fatias,
  onFatia,
}: {
  participantes: Array<{
    userId: string;
    papel: string;
    nome: string;
    equipeId: string | null;
    equipe: string;
  }>;
  fatias: Record<string, string>;
  onFatia: (userId: string, value: string) => void;
}) {
  return (
    <div className="space-y-3">
      {agruparParticipantesPorEquipe(participantes).map((bloco, index) => (
        <div key={bloco.chave} className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Equipe {index + 1}
            {bloco.equipe ? ` · ${bloco.equipe}` : ""}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {bloco.corretores.map((item) => (
              <PercentField
                key={item.userId}
                label={`Corretor · ${item.nome}`}
                value={fatias[item.userId] ?? ""}
                onChange={(value) => onFatia(item.userId, value)}
              />
            ))}
            {bloco.gerentes.map((item) => (
              <PercentField
                key={item.userId}
                label={`Gerente · ${item.nome}`}
                value={fatias[item.userId] ?? ""}
                onChange={(value) => onFatia(item.userId, value)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CamposPercentuaisComissao({
  isSolo,
  values,
  splitTotal,
  onChange,
  rateio,
}: {
  isSolo: boolean;
  values: ParcelaComissaoForm;
  splitTotal: number;
  onChange: (campo: keyof ParcelaComissaoForm, value: string) => void;
  rateio?: {
    participantes: Array<{
      userId: string;
      papel: string;
      nome: string;
      equipeId: string | null;
      equipe: string;
    }>;
    fatias: Record<string, string>;
    onFatia: (userId: string, value: string) => void;
  };
}) {
  if (isSolo) {
    return (
      <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <PercentField
            label="Comissão (% sobre o VGV)"
            value={values.percentualImobiliaria}
            onChange={(value) => onChange("percentualImobiliaria", value)}
          />
          <PercentField
            label="ISS"
            value={values.percentualIss}
            onChange={(value) => onChange("percentualIss", value)}
          />
          <PercentField
            label="Tributos"
            value={values.percentualTributos}
            onChange={(value) => onChange("percentualTributos", value)}
          />
          <PercentField
            label="Caixa"
            value={values.percentualCaixa}
            onChange={(value) => onChange("percentualCaixa", value)}
          />
          <PercentField
            label="Uso pessoal"
            value={values.percentualCorretor}
            onChange={(value) => onChange("percentualCorretor", value)}
          />
        </div>
        <p
          className={cn(
            "text-xs",
            Math.abs(splitTotal - 100) < 0.001
              ? "text-emerald-600"
              : "text-destructive",
          )}
        >
          Caixa + uso pessoal: {splitTotal.toLocaleString("pt-BR")}% (deve somar
          100% da líquida)
        </p>
      </>
    );
  }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <PercentField
          label="Imobiliária"
          value={values.percentualImobiliaria}
          onChange={(value) => onChange("percentualImobiliaria", value)}
        />
        <PercentField
          label="ISS"
          value={values.percentualIss}
          onChange={(value) => onChange("percentualIss", value)}
        />
        <PercentField
          label="Tributos"
          value={values.percentualTributos}
          onChange={(value) => onChange("percentualTributos", value)}
        />
      </div>
      {rateio ? (
        <CamposRateioPessoas
          participantes={rateio.participantes}
          fatias={rateio.fatias}
          onFatia={rateio.onFatia}
        />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {rateio ? null : (
          <>
            <PercentField
              label="Corretor"
              value={values.percentualCorretor}
              onChange={(value) => onChange("percentualCorretor", value)}
            />
            <PercentField
              label="Gerente"
              value={values.percentualGerente}
              onChange={(value) => onChange("percentualGerente", value)}
            />
          </>
        )}
        <PercentField
          label="Caixa"
          value={values.percentualCaixa}
          onChange={(value) => onChange("percentualCaixa", value)}
        />
        <PercentField
          label="Sócios"
          value={values.percentualSocios}
          onChange={(value) => onChange("percentualSocios", value)}
        />
      </div>
      <p
        className={cn(
          "text-xs",
          Math.abs(splitTotal - 100) < 0.001
            ? "text-emerald-600"
            : "text-destructive",
        )}
      >
        Corretor + gerente + caixa + sócios:{" "}
        {splitTotal.toLocaleString("pt-BR")}% (deve somar 100%)
      </p>
    </>
  );
}

function PercentField({
  label,
  value,
  onChange,
  required = true,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="relative">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="pr-8"
          required={required}
          disabled={disabled}
        />
        <Percent className="absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
      </div>
    </div>
  );
}

function Summary({
  label,
  value,
  emphasized,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "wrap-break-word",
          emphasized && "font-semibold text-primary",
        )}
      >
        {value}
      </p>
    </div>
  );
}
