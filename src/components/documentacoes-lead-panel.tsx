import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  TriangleAlert,
  Plus,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ApiError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import {
  createDocumentoTag,
  deleteArquivo,
  downloadArquivoFile,
  downloadArquivosZip,
  fetchArquivos,
  fetchDocumentoTags,
  previewArquivo,
  saveBlob,
  shareArquivos,
  updateArquivo,
  uploadArquivo,
  type ArquivoCategoria,
  type ArquivoDocumento,
  type ArquivoVinculoTipo,
  type DocumentoTag,
} from "@/lib/arquivos-api";
import {
  assuntoAnaliseLead,
  corpoAnaliseLead,
  type DocumentoLinkFuturo,
} from "@/lib/lead-mailto";
import { fetchLeadById, type ApiLead } from "@/lib/leads-api";
import { useCatalog } from "@/lib/catalog-store";
import { DEFAULT_CCA_COLOR } from "@/lib/catalog-colors";
import { cn, formatCpfCnpj } from "@/lib/utils";
import { SOFT_BTN } from "@/lib/soft-btn";
import {
  FILTER_CONTROL,
  FILTER_SEARCH_ICON,
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
} from "@/lib/filter-bar";

const PAGE_SIZE = 9;
const ACCEPT_DOCUMENTOS =
  "application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";
const MAX_BYTES = 5 * 1024 * 1024;

function nomePadrao(file: File) {
  return file.name.replace(/\.[^.]+$/, "") || file.name;
}

function arquivoPermitido(file: File) {
  const mime = file.type.toLowerCase();
  const nome = file.name.toLowerCase();
  const tipoOk =
    mime === "application/pdf" ||
    mime.startsWith("image/") ||
    /\.(pdf|jpe?g|png|webp|gif)$/.test(nome);
  return tipoOk && file.size <= MAX_BYTES;
}

const CATEGORIA_LABEL: Record<ArquivoCategoria, string> = {
  ficha: "Ficha",
  proposta: "Propostas",
  outro: "Outros arquivos",
};

const CATEGORIA_PILL: Record<ArquivoCategoria, string> = {
  ficha: "bg-[#E7F1FF] text-[#2563EB]",
  proposta: "bg-[#F3E8FF] text-[#7C3AED]",
  outro: "bg-[#E7F8EE] text-[#16A34A]",
};

function canGestor() {
  const role = getSession()?.role;
  return role === "admin" || role === "gerente" || role === "super_admin";
}

function podeExcluirArquivo(item: DocRow, userId?: string) {
  if (item.escopo !== "proprio") return false;
  if (userId && item.uploadedBy?.id === userId) return true;
  return item.categoria === "outro";
}

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = date.toLocaleDateString("pt-BR");
  const time = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} · ${time}`;
}

function empreendimentoDoLead(lead: ApiLead) {
  const principal = lead.empreendimento?.nome?.trim();
  if (principal) return principal;
  const interesse = (lead.interessesEmpreendimento ?? []).find(
    (item) =>
      !item.removidoEm &&
      item.status !== "descartado" &&
      Boolean(item.empreendimento?.nome?.trim()),
  );
  return interesse?.empreendimento?.nome?.trim() ?? "";
}

function resumoEmailDoLead(lead: ApiLead): LeadEmailResumo {
  return {
    nome: lead.nome,
    cpf: lead.cpf,
    telefone: lead.telefone,
    email: lead.email,
    empreendimento: empreendimentoDoLead(lead) || null,
  };
}

function fileKind(item: ArquivoDocumento) {
  const name = `${item.nomeOriginal} ${item.nome}`.toLowerCase();
  const mime = (item.mime || "").toLowerCase();
  if (mime.includes("pdf") || name.endsWith(".pdf")) {
    return { label: "PDF", className: "bg-[#FDECEC] text-[#E11D48]" };
  }
  if (mime.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/.test(name)) {
    return { label: "JPG", className: "bg-[#E7F1FF] text-[#2563EB]" };
  }
  if (name.endsWith(".xls") || name.endsWith(".xlsx") || mime.includes("sheet")) {
    return { label: "XLS", className: "bg-[#E7F8EE] text-[#16A34A]" };
  }
  return { label: "ARQ", className: "bg-[#F1F5F9] text-[#475569]" };
}

type DocRow = ArquivoDocumento & { escopo: "proprio" | "relacionado" };

export type LeadEmailResumo = {
  nome: string;
  cpf?: string | null;
  telefone?: string | null;
  email?: string | null;
  empreendimento?: string | null;
};

export function DocumentacoesLeadPanel({
  leadId,
  entityType = "lead",
  entityId,
  extraVinculo,
  related,
  descricao = "Arquivos e documentos vinculados a este lead.",
  leadResumo,
  onActivity,
}: {
  leadId?: string;
  entityType?: ArquivoVinculoTipo;
  entityId?: string;
  extraVinculo?: { entityType: ArquivoVinculoTipo; entityId: string };
  related?: { entityType: ArquivoVinculoTipo; entityId: string; label: string };
  descricao?: string;
  leadResumo?: LeadEmailResumo | null;
  onActivity?: () => void;
}) {
  const alvoId = entityId ?? leadId ?? "";
  const gestor = canGestor();
  const userId = getSession()?.id;
  const [items, setItems] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<"todas" | ArquivoCategoria>("todas");
  const [vista, setVista] = useState<"lista" | "categorias">("lista");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [emailAssunto, setEmailAssunto] = useState("");
  const [emailCorpo, setEmailCorpo] = useState("");
  const [ccaId, setCcaId] = useState("");
  const [ccaCreateOpen, setCcaCreateOpen] = useState(false);
  const [ccaNome, setCcaNome] = useState("");
  const [ccaEmail, setCcaEmail] = useState("");
  const [ccaSaving, setCcaSaving] = useState(false);
  const { catalog, addItem } = useCatalog();
  const ccas = catalog.cca ?? [];
  const fileRef = useRef<HTMLInputElement>(null);
  const [tags, setTags] = useState<DocumentoTag[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [nomeEditId, setNomeEditId] = useState<string | null>(null);
  const [nomeDraft, setNomeDraft] = useState("");
  const [newTag, setNewTag] = useState("");
  const [conjuge, setConjuge] = useState(false);
  const fluxoMailto = entityType === "lead" && Boolean(alvoId);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [proprios, catalog] = await Promise.all([
        fetchArquivos({ entityType, entityId: alvoId }),
        fetchDocumentoTags(false),
      ]);
      setTags(catalog);
      const base = proprios.map((item) => ({ ...item, escopo: "proprio" as const }));
      if (related?.entityId) {
        const extras = await fetchArquivos({
          entityType: related.entityType,
          entityId: related.entityId,
        });
        const relacionados = extras
          .filter((item) => !proprios.some((own) => own.id === item.id))
          .map((item) => ({ ...item, escopo: "relacionado" as const }));
        setItems([...base, ...relacionados]);
      } else {
        setItems(base);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível carregar os documentos.",
      );
    } finally {
      setLoading(false);
    }
  }, [entityType, alvoId, related?.entityId, related?.entityType]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((item) => {
      if (categoria !== "todas" && item.categoria !== categoria) return false;
      if (!q) return true;
      return item.nome.toLowerCase().includes(q) || item.nomeOriginal.toLowerCase().includes(q);
    });
  }, [items, busca, categoria]);

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const pagina = filtrados.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const todosMarcados = pagina.length > 0 && pagina.every((item) => selected.has(item.id));

  useEffect(() => {
    setPage(1);
  }, [busca, categoria, vista]);

  function toggle(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePagina() {
    setSelected((cur) => {
      const next = new Set(cur);
      if (todosMarcados) pagina.forEach((item) => next.delete(item.id));
      else pagina.forEach((item) => next.add(item.id));
      return next;
    });
  }

  async function baixar(id: string) {
    try {
      const { blob, filename } = await downloadArquivoFile(id);
      saveBlob(blob, filename);
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha no download.");
    }
  }

  async function ver(id: string) {
    try {
      const { url } = await previewArquivo(id);
      window.open(url, "_blank", "noopener,noreferrer");
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível abrir o arquivo.");
    }
  }

  async function enviarArquivos(list: FileList | File[] | null) {
    const files = Array.from(list ?? []);
    if (files.length === 0 || !alvoId) return;
    if (files.some((file) => !arquivoPermitido(file))) {
      toast.error("Envie PDF ou imagem de até 5 MB.");
      return;
    }
    setBusy(true);
    let enviados = 0;
    let ultimoId: string | null = null;
    try {
      for (const file of files) {
        const criado = await uploadArquivo({
          file,
          entityType,
          entityId: alvoId,
          nome: nomePadrao(file),
          categoria: "outro",
          tagIds: [],
          titular: conjuge ? "conjuge" : "proponente",
          extraEntityType: extraVinculo?.entityType,
          extraEntityId: extraVinculo?.entityId,
        });
        enviados += 1;
        ultimoId = criado.id;
      }
      toast.success(
        enviados === 1 ? "Documento enviado." : `${enviados} documentos enviados.`,
      );
      onActivity?.();
      await load();
      if (enviados === 1 && ultimoId) setEditId(ultimoId);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : enviados > 0
            ? `${enviados} enviado(s). Os demais falharam.`
            : "Falha no envio.",
      );
      if (enviados > 0) await load();
    } finally {
      setBusy(false);
    }
  }

  async function salvarNome(id: string) {
    const nome = nomeDraft.trim();
    const atual = items.find((item) => item.id === id);
    if (!nome) {
      toast.error("Informe o nome do documento.");
      return;
    }
    if (atual && nome === atual.nome) {
      setNomeEditId(null);
      return;
    }
    try {
      await updateArquivo(id, { nomeExibicao: nome });
      setNomeEditId(null);
      onActivity?.();
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível alterar o nome.",
      );
    }
  }

  async function salvarTags(id: string, next: string[]) {
    try {
      await updateArquivo(id, { tagIds: next });
      onActivity?.();
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar as tags.",
      );
    }
  }

  async function criarTag(aplicarEm: string) {
    const nomeTag = newTag.trim();
    if (!nomeTag) return;
    setBusy(true);
    try {
      const tag = await createDocumentoTag(nomeTag);
      setTags((cur) =>
        [...cur, tag].sort((a, b) => a.nome.localeCompare(b.nome)),
      );
      setNewTag("");
      const atual = items.find((item) => item.id === aplicarEm);
      await updateArquivo(aplicarEm, {
        tagIds: [...(atual?.tags.map((t) => t.id) ?? []), tag.id],
      });
      toast.success("Tag criada.");
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível criar a tag.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function excluir(arquivoId: string) {
    try {
      await deleteArquivo(arquivoId, entityType, alvoId);
      toast.success("Arquivo removido.");
      setSelected((cur) => {
        const next = new Set(cur);
        next.delete(arquivoId);
        return next;
      });
      onActivity?.();
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível excluir.");
    }
  }

  async function baixarSelecionados() {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const { blob, filename } = await downloadArquivosZip({
        entityType,
        entityId: alvoId,
        ids: [...selected],
      });
      saveBlob(blob, filename);
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha ao baixar os arquivos.");
    } finally {
      setBusy(false);
    }
  }

  function documentosParaLinks(): DocumentoLinkFuturo[] {
    const base = selected.size > 0 ? items.filter((item) => selected.has(item.id)) : items;
    return base.map((item) => ({ arquivoId: item.id, nome: item.nome }));
  }

  function mensagemDoLead(resumo: LeadEmailResumo) {
    const session = getSession();
    const nome = resumo.nome?.trim() ?? "";
    const cpfBruto = resumo.cpf?.trim() ?? "";
    const cpf = cpfBruto ? formatCpfCnpj(cpfBruto) : "";
    const empreendimento = resumo.empreendimento?.trim() ?? "";
    const base = {
      empreendimento,
      nome,
      cpf,
      telefone: resumo.telefone?.trim() ?? "",
      email: resumo.email?.trim() ?? "",
      observacoes: "",
      corretorNome: session?.name?.trim() ?? "",
      corretorTelefone: (session?.phone || session?.whatsapp || "").trim(),
    };
    return {
      subject: assuntoAnaliseLead(nome, cpf, empreendimento),
      text: corpoAnaliseLead({ ...base, documentos: documentosParaLinks() }),
    };
  }

  function emailDestino(valor?: string | null) {
    const email = valor?.trim() ?? "";
    if (!email || email.includes("exemplo.local") || email.endsWith("@sem-email.local")) {
      return "";
    }
    return email;
  }

  async function abrirPreparacao() {
    if (items.length === 0) {
      toast.error("Este lead ainda não tem documento para anexar.");
      return;
    }
    try {
      let resumo: LeadEmailResumo;
      try {
        resumo = resumoEmailDoLead(await fetchLeadById(alvoId));
      } catch (err) {
        if (!leadResumo?.nome) throw err;
        resumo = leadResumo;
      }
      const mensagem = mensagemDoLead(resumo);
      setEmailAssunto(mensagem.subject);
      setEmailCorpo(mensagem.text);
      setEmail(emailDestino(resumo.email));
      setCcaId("");
      setShareOpen(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível ler o cadastro do lead.");
    }
  }

  function aplicarCca(id: string) {
    setCcaId(id);
    if (!id) return;
    const escolhido = ccas.find((item) => item.id === id);
    const emailCca = escolhido?.email?.trim() ?? "";
    if (emailCca) {
      setEmail(emailCca);
      return;
    }
    toast.error("Este CCA ainda não tem e-mail. Informe o e-mail ou cadastre outro CCA.");
  }

  async function criarCca() {
    const nome = ccaNome.trim();
    const emailNovo = ccaEmail.trim();
    if (!nome) {
      toast.error("Informe o nome do CCA.");
      return;
    }
    if (!emailNovo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNovo)) {
      toast.error("Informe um e-mail válido para o CCA.");
      return;
    }
    setCcaSaving(true);
    try {
      const criado = await addItem({
        type: "cca",
        label: nome,
        color: DEFAULT_CCA_COLOR,
        email: emailNovo,
      });
      setCcaId(criado.id);
      setEmail(criado.email?.trim() || emailNovo);
      setCcaCreateOpen(false);
      setCcaNome("");
      setCcaEmail("");
      toast.success("CCA cadastrado.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível cadastrar o CCA.");
    } finally {
      setCcaSaving(false);
    }
  }

  async function enviarEmail() {
    if (!email.trim()) {
      toast.error("Informe o e-mail.");
      return;
    }
    setBusy(true);
    try {
      await shareArquivos({
        entityType,
        entityId: alvoId,
        email: email.trim(),
        ids: selected.size ? [...selected] : undefined,
        all: selected.size === 0,
        ...(emailAssunto.trim() ? { subject: emailAssunto.trim() } : {}),
        ...(emailCorpo.trim() ? { text: emailCorpo.trim() } : {}),
      });
      toast.success("E-mail enviado com a documentação em anexo.");
      setShareOpen(false);
      setEmail("");
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha no envio.");
    } finally {
      setBusy(false);
    }
  }

  const grupos = (["ficha", "proposta", "outro"] as const)
    .map((id) => ({
      id,
      label: CATEGORIA_LABEL[id],
      items: filtrados.filter((item) => item.categoria === id),
    }))
    .filter((grupo) => grupo.items.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#0B3148] dark:text-[#E7F4FA]">
            <FileText className="h-5 w-5 text-[#079ED4]" />
            Documentações
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {descricao}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className={FILTER_SEARCH_ICON} />
          <Input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por nome do documento..."
            className={cn("pl-9", FILTER_CONTROL)}
          />
        </div>
        <Select value={categoria} onValueChange={(value) => setCategoria(value as typeof categoria)}>
          <SelectTrigger className={cn("w-[190px]", FILTER_CONTROL)}>
            <SelectValue placeholder="Todas as categorias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as categorias</SelectItem>
            <SelectItem value="ficha">Ficha</SelectItem>
            <SelectItem value="proposta">Propostas</SelectItem>
            <SelectItem value="outro">Outros arquivos</SelectItem>
          </SelectContent>
        </Select>
        {entityType === "lead" ? (
          <Button
            type="button"
            variant={conjuge ? "default" : "outline"}
            className={conjuge ? "h-9 rounded-lg bg-[#079ED4] px-3 text-white hover:bg-[#05749E]" : SOFT_BTN}
            onClick={() => setConjuge((atual) => !atual)}
          >
            {conjuge ? "Proponente 2 ligado" : "Proponente 2"}
          </Button>
        ) : null}
        <Button
          type="button"
          className="h-9 rounded-lg bg-[#079ED4] px-3 text-white hover:bg-[#05749E]"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Plus className="mr-1.5 h-4 w-4" />
          )}
          Enviar arquivo
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept={ACCEPT_DOCUMENTOS}
        className="hidden"
        onChange={(event) => {
          void enviarArquivos(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={FILTER_VISTA_WRAP}>
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5",
              FILTER_VISTA_BTN,
              vista === "lista" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("lista")}
          >
            <List className="h-3.5 w-3.5" /> Lista
          </button>
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5",
              FILTER_VISTA_BTN,
              vista === "categorias" && FILTER_VISTA_BTN_ACTIVE,
            )}
            onClick={() => setVista("categorias")}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Categorias
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#5C6B76]">
          <span className="rounded-full bg-[#E7F4FA] px-2.5 py-1 text-xs font-medium text-[#05749E]">
            {selected.size} selecionados
          </span>
          {gestor ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={SOFT_BTN}
                disabled={busy || selected.size === 0}
                onClick={() => void baixarSelecionados()}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Baixar selecionados
              </Button>
            </>
          ) : null}
          {fluxoMailto ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={SOFT_BTN}
              onClick={() => void abrirPreparacao()}
            >
              <Mail className="mr-1.5 h-3.5 w-3.5" />
              Enviar por e-mail
            </Button>
          ) : gestor ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={SOFT_BTN}
              disabled={items.length === 0}
              onClick={() => {
                setEmailAssunto("");
                setEmailCorpo("");
                setShareOpen(true);
              }}
            >
              <Mail className="mr-1.5 h-3.5 w-3.5" />
              Enviar por e-mail
            </Button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando documentos…
        </p>
      ) : vista === "categorias" ? (
        <div className="space-y-4">
          {grupos.length === 0 ? (
            <p className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
              Nenhum documento encontrado.
            </p>
          ) : (
            grupos.map((grupo) => (
              <section key={grupo.id} className="overflow-hidden rounded-xl border bg-card">
                <h3 className="border-b bg-muted/40 px-3 py-2 text-sm font-semibold">
                  {grupo.label} ({grupo.items.length})
                </h3>
                <Tabela
                  rows={grupo.items}
                  selected={selected}
                  tags={tags}
                  gestor={gestor}
                  userId={userId}
                  editId={editId}
                  nomeEditId={nomeEditId}
                  nomeDraft={nomeDraft}
                  newTag={newTag}
                  busy={busy}
                  onToggle={toggle}
                  onToggleAll={() => {
                    setSelected((cur) => {
                      const next = new Set(cur);
                      const all = grupo.items.every((item) => next.has(item.id));
                      grupo.items.forEach((item) => {
                        if (all) next.delete(item.id);
                        else next.add(item.id);
                      });
                      return next;
                    });
                  }}
                  allChecked={grupo.items.every((item) => selected.has(item.id))}
                  onDownload={(id) => void baixar(id)}
                  onView={(id) => void ver(id)}
                  onDelete={(id) => void excluir(id)}
                  onEditTags={(id) => setEditId((cur) => (cur === id ? null : id))}
                  onStartRename={(item) => {
                    setNomeEditId(item.id);
                    setNomeDraft(item.nome);
                  }}
                  onNomeDraft={setNomeDraft}
                  onSaveNome={(id) => void salvarNome(id)}
                  onCancelNome={() => setNomeEditId(null)}
                  onToggleTag={(item, tagId) => {
                    const on = item.tags.some((t) => t.id === tagId);
                    const next = on
                      ? item.tags.filter((t) => t.id !== tagId).map((t) => t.id)
                      : [...item.tags.map((t) => t.id), tagId];
                    void salvarTags(item.id, next);
                  }}
                  onNewTag={setNewTag}
                  onCreateTag={(id) => void criarTag(id)}
                />
              </section>
            ))
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Tabela
            rows={pagina}
            selected={selected}
            tags={tags}
            gestor={gestor}
            userId={userId}
            editId={editId}
            nomeEditId={nomeEditId}
            nomeDraft={nomeDraft}
            newTag={newTag}
            busy={busy}
            onToggle={toggle}
            onToggleAll={togglePagina}
            allChecked={todosMarcados}
            onDownload={(id) => void baixar(id)}
            onView={(id) => void ver(id)}
            onDelete={(id) => void excluir(id)}
            onEditTags={(id) => setEditId((cur) => (cur === id ? null : id))}
            onStartRename={(item) => {
              setNomeEditId(item.id);
              setNomeDraft(item.nome);
            }}
            onNomeDraft={setNomeDraft}
            onSaveNome={(id) => void salvarNome(id)}
            onCancelNome={() => setNomeEditId(null)}
            onToggleTag={(item, tagId) => {
              const on = item.tags.some((t) => t.id === tagId);
              const next = on
                ? item.tags.filter((t) => t.id !== tagId).map((t) => t.id)
                : [...item.tags.map((t) => t.id), tagId];
              void salvarTags(item.id, next);
            }}
            onNewTag={setNewTag}
            onCreateTag={(id) => void criarTag(id)}
          />
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
            <span>
              Mostrando {pagina.length} de {filtrados.length} documentos
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-6 text-center font-medium text-foreground">{page}</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Enviar por e-mail</DialogTitle>
            <DialogDescription>
              {selected.size
                ? `${selected.size} documento(s) selecionado(s) seguem anexados no e-mail.`
                : "Todos os documentos deste cadastro seguem anexados no e-mail."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div
              role="alert"
              className="flex gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-amber-950 dark:text-amber-50"
            >
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Envio pelo e-mail da Zone Connection
                </p>
                <p className="text-xs leading-relaxed">
                  Este e-mail está sendo enviado com o e-mail da Zone
                  Connection. Estamos trabalhando para enviar com o e-mail da
                  imobiliária. Em breve estará pronto e disponível para uso.
                </p>
              </div>
            </div>
            {fluxoMailto ? (
              <div className="space-y-1.5">
                <Label>CCA</Label>
                <div className="flex gap-2">
                  <Select
                    value={ccaId || "__none__"}
                    onValueChange={(value) =>
                      aplicarCca(value === "__none__" ? "" : value)
                    }
                  >
                    <SelectTrigger className="h-10 flex-1">
                      <SelectValue placeholder="Selecionar CCA" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Sem CCA</SelectItem>
                      {ccas.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.label}
                          {item.email ? ` · ${item.email}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => {
                      setCcaNome("");
                      setCcaEmail("");
                      setCcaCreateOpen(true);
                    }}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Novo CCA
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Opcional. Ao selecionar o CCA, o e-mail dele preenche o campo abaixo.
                </p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="doc-share-email">E-mail</Label>
              <Input
                id="doc-share-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nome@email.com"
              />
            </div>
            {emailCorpo ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-share-assunto">Assunto</Label>
                  <Input
                    id="doc-share-assunto"
                    value={emailAssunto}
                    onChange={(event) => setEmailAssunto(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-share-corpo">Mensagem</Label>
                  <Textarea
                    id="doc-share-corpo"
                    value={emailCorpo}
                    onChange={(event) => setEmailCorpo(event.target.value)}
                    rows={12}
                    className="text-sm leading-relaxed"
                  />
                </div>
              </>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShareOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={busy} onClick={() => void enviarEmail()}>
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              Enviar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ccaCreateOpen} onOpenChange={setCcaCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo CCA</DialogTitle>
            <DialogDescription>
              Informe o nome e o e-mail. O e-mail entra no envio da documentação.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="doc-share-cca-nome">Nome</Label>
              <Input
                id="doc-share-cca-nome"
                value={ccaNome}
                onChange={(event) => setCcaNome(event.target.value)}
                placeholder="Ex.: CCA Norte"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-share-cca-email">E-mail</Label>
              <Input
                id="doc-share-cca-email"
                type="email"
                value={ccaEmail}
                onChange={(event) => setCcaEmail(event.target.value)}
                placeholder="cca@email.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCcaCreateOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="button" disabled={ccaSaving} onClick={() => void criarCca()}>
              {ccaSaving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
              Salvar CCA
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Tabela({
  rows,
  selected,
  tags,
  gestor,
  userId,
  editId,
  nomeEditId,
  nomeDraft,
  newTag,
  busy,
  allChecked,
  onToggle,
  onToggleAll,
  onDownload,
  onView,
  onDelete,
  onEditTags,
  onStartRename,
  onNomeDraft,
  onSaveNome,
  onCancelNome,
  onToggleTag,
  onNewTag,
  onCreateTag,
}: {
  rows: DocRow[];
  selected: Set<string>;
  tags: DocumentoTag[];
  gestor: boolean;
  userId?: string;
  editId: string | null;
  nomeEditId: string | null;
  nomeDraft: string;
  newTag: string;
  busy: boolean;
  allChecked: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onDownload: (id: string) => void;
  onView: (id: string) => void;
  onDelete: (id: string) => void;
  onEditTags: (id: string) => void;
  onStartRename: (item: DocRow) => void;
  onNomeDraft: (value: string) => void;
  onSaveNome: (id: string) => void;
  onCancelNome: () => void;
  onToggleTag: (item: DocRow, tagId: string) => void;
  onNewTag: (value: string) => void;
  onCreateTag: (id: string) => void;
}) {
  const tagsManuais = tags.filter(
    (tag) =>
      tag.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase() !== "conjuge",
  );
  if (rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Nenhum documento encontrado.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-[var(--logo-wash)] text-left text-xs text-muted-foreground">
          <tr>
            <th className="w-10 px-3 py-2.5 font-medium">
              <Checkbox checked={allChecked} onCheckedChange={onToggleAll} aria-label="Selecionar página" />
            </th>
            <th className="px-2 py-2.5 font-medium">Nome do documento</th>
            <th className="px-2 py-2.5 font-medium">Categoria</th>
            <th className="px-2 py-2.5 font-medium">Data de envio</th>
            <th className="px-3 py-2.5 text-right font-medium">Ações</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const kind = fileKind(item);
            const podeEditar = item.escopo === "proprio";
            const podeExcluir = podeExcluirArquivo(item, userId);
            return (
              <Fragment key={item.id}>
              <tr className="border-t">
                <td className="px-3 py-2.5">
                  <Checkbox
                    checked={selected.has(item.id)}
                    onCheckedChange={() => onToggle(item.id)}
                    aria-label={`Selecionar ${item.nome}`}
                  />
                </td>
                <td className="px-2 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[9px] font-bold",
                        kind.className,
                      )}
                    >
                      {kind.label}
                    </span>
                    {nomeEditId === item.id ? (
                      <div className="flex min-w-0 items-center gap-1">
                        <Input
                          value={nomeDraft}
                          autoFocus
                          onChange={(e) => onNomeDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              onSaveNome(item.id);
                            }
                            if (e.key === "Escape") onCancelNome();
                          }}
                          className="h-8"
                        />
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => onSaveNome(item.id)}>
                          <Check className="h-4 w-4 text-[#079ED4]" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={onCancelNome}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span className="truncate font-medium">{item.nome}</span>
                        {podeEditar ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0"
                            aria-label={`Alterar nome de ${item.nome}`}
                            onClick={() => onStartRename(item)}
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#079ED4]" />
                          </Button>
                        ) : null}
                      </>
                    )}
                    {item.escopo === "relacionado" ? (
                      <span className="rounded-full bg-[#E7F4FA] px-1.5 py-0.5 text-[10px] font-medium text-[#05749E]">
                        Lead / cliente
                      </span>
                    ) : null}
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {kind.label}
                    </span>
                  </div>
                  {item.tags.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1 pl-10">
                      {item.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="rounded-full bg-[#E7F4FA] px-2 py-0.5 text-[10px] font-medium text-[#05749E]"
                        >
                          {tag.nome}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </td>
                <td className="px-2 py-2.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", CATEGORIA_PILL[item.categoria])}>
                    {CATEGORIA_LABEL[item.categoria]}
                  </span>
                </td>
                <td className="whitespace-nowrap px-2 py-2.5 text-muted-foreground">
                  {formatWhen(item.createdAt)}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex justify-end">
                    {podeEditar ? (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-[#079ED4]"
                        aria-label={`Categorizar ${item.nome}`}
                        onClick={() => onEditTags(item.id)}
                      >
                        <Tags className="h-4 w-4" />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-[#079ED4]"
                      aria-label={`Baixar ${item.nome}`}
                      onClick={() => onDownload(item.id)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    {podeExcluir ? (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        aria-label={`Excluir ${item.nome}`}
                        onClick={() => onDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : null}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Mais ações">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onView(item.id)}>
                          <Eye className="mr-2 h-4 w-4" /> Ver
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDownload(item.id)}>
                          <Download className="mr-2 h-4 w-4" /> Baixar
                        </DropdownMenuItem>
                        {podeEditar ? (
                          <DropdownMenuItem onClick={() => onStartRename(item)}>
                            <Pencil className="mr-2 h-4 w-4" /> Alterar nome
                          </DropdownMenuItem>
                        ) : null}
                        {podeEditar ? (
                          <DropdownMenuItem onClick={() => onEditTags(item.id)}>
                            <Tags className="mr-2 h-4 w-4" /> Categorizar
                          </DropdownMenuItem>
                        ) : null}
                        {podeExcluir ? (
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => onDelete(item.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Excluir
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
              {editId === item.id && podeEditar ? (
                <tr className="border-t bg-muted/20">
                  <td colSpan={5} className="px-3 py-3">
                    <p className="mb-2 text-xs text-muted-foreground">
                      Opcional. Marque o tipo do documento se quiser.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {tagsManuais.map((tag) => {
                        const on = item.tags.some((t) => t.id === tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => onToggleTag(item, tag.id)}
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                              on
                                ? "border-[#079ED4] bg-[#E7F4FA] text-[#0B3148]"
                                : "border-[#E2E8EC] bg-white text-[#16324A] hover:border-[#B7D7E6] hover:bg-[#F3FAFD]",
                            )}
                          >
                            {tag.nome}
                          </button>
                        );
                      })}
                    </div>
                    {gestor ? (
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <Input
                          placeholder="Criar nova tag"
                          value={newTag}
                          onChange={(e) => onNewTag(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              onCreateTag(item.id);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className={SOFT_BTN}
                          onClick={() => onCreateTag(item.id)}
                          disabled={busy}
                        >
                          <Pencil className="mr-1 h-4 w-4" />
                          Criar
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
