import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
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
import { SOFT_BTN, SOFT_BTN_ACTIVE } from "@/lib/soft-btn";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Check,
  Download,
  Eye,
  FileText,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Tags,
  Trash2,
  X,
} from "lucide-react";

const ACCEPT_DOCUMENTOS =
  "application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";
const MAX_BYTES = 5 * 1024 * 1024;

function canGestor() {
  const role = getSession()?.role;
  return role === "admin" || role === "gerente" || role === "super_admin";
}

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString("pt-BR");
  } catch {
    return iso;
  }
}

function formatBytes(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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

function TagChip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
        active
          ? "border-[#079ED4] bg-[#E7F4FA] text-[#0B3148] dark:border-[#079ED4]/60 dark:bg-[#079ED4]/20 dark:text-[#E7F4FA]"
          : "border-[#E2E8EC] bg-white text-[#16324A] hover:border-[#B7D7E6] hover:bg-[#F3FAFD] dark:border-white/15 dark:bg-[#1c2430] dark:text-[#f8fafc]",
      )}
    >
      {children}
    </button>
  );
}

export function DocumentosPanel({
  entityType,
  entityId,
  categoria = "outro",
  extraVinculo,
  related,
  title = "Documentos",
  allowUpload = true,
  uploadNonce = 0,
  onActivity,
  embedded = false,
  showConjuge = true,
  tagsTitle = "Tags",
  tagsDescription = "Opcional. Marque o tipo do documento se quiser.",
}: {
  entityType: ArquivoVinculoTipo;
  entityId: string;
  categoria?: ArquivoCategoria;
  extraVinculo?: { entityType: ArquivoVinculoTipo; entityId: string };
  related?: { entityType: ArquivoVinculoTipo; entityId: string; label: string };
  title?: string;
  allowUpload?: boolean;
  /** Incrementar para abrir o seletor de arquivo. */
  uploadNonce?: number;
  /** Disparado depois de enviar, baixar, ver, excluir ou compartilhar. */
  onActivity?: () => void;
  /** Sem o título próprio, para entrar dentro de outro bloco. */
  embedded?: boolean;
  /** Documentação de lead usa o bloco do cônjuge. Contas financeiras não. */
  showConjuge?: boolean;
  tagsTitle?: string;
  tagsDescription?: string;
}) {
  const gestor = canGestor();
  const userId = getSession()?.id;
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<ArquivoDocumento[]>([]);
  const [relatedItems, setRelatedItems] = useState<ArquivoDocumento[]>([]);
  const [tags, setTags] = useState<DocumentoTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [conjuge, setConjuge] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editId, setEditId] = useState<string | null>(null);
  const [nomeEditId, setNomeEditId] = useState<string | null>(null);
  const [nomeDraft, setNomeDraft] = useState("");
  const [filterTag, setFilterTag] = useState("");
  const [over, setOver] = useState(false);

  const load = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    try {
      const [list, catalog] = await Promise.all([
        fetchArquivos({ entityType, entityId, categoria }),
        fetchDocumentoTags(false),
      ]);
      setItems(list);
      setTags(catalog);
      if (related?.entityId) {
        const extra = await fetchArquivos({
          entityType: related.entityType,
          entityId: related.entityId,
        });
        setRelatedItems(extra.filter((d) => !list.some((x) => x.id === d.id)));
      } else {
        setRelatedItems([]);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar os documentos.",
      );
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, categoria, related?.entityId, related?.entityType]);

  useEffect(() => {
    void load();
  }, [load]);

  function abrirSeletor() {
    if (!allowUpload || busy) return;
    fileRef.current?.click();
  }

  useEffect(() => {
    if (uploadNonce > 0 && allowUpload) abrirSeletor();
    // abrirSeletor depende só de allowUpload/busy; o nonce é o gatilho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadNonce, allowUpload]);

  const visible = useMemo(() => {
    if (!filterTag) return items;
    return items.filter((item) =>
      item.tags.some((t) =>
        t.nome.toLowerCase().includes(filterTag.toLowerCase()),
      ),
    );
  }, [items, filterTag]);

  const ehConjuge = (item: ArquivoDocumento) =>
    item.tags.some((tag) => {
      const nome = tag.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      return nome === "conjuge";
    });
  const tagsManuais = tags.filter(
    (tag) =>
      tag.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase() !== "conjuge",
  );
  const docsProponente = visible.filter((item) => !ehConjuge(item));
  const docsConjuge = visible.filter((item) => ehConjuge(item));
  const docsOrdenados = [...docsProponente, ...docsConjuge];

  async function enviarArquivos(list: FileList | File[] | null) {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const invalidos = files.filter((file) => !arquivoPermitido(file));
    if (invalidos.length > 0) {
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
          entityId,
          nome: nomePadrao(file),
          categoria,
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

  async function criarTag(aplicarEm?: string) {
    const nomeTag = newTag.trim();
    if (!nomeTag) return;
    setBusy(true);
    try {
      const tag = await createDocumentoTag(nomeTag);
      setTags((cur) =>
        [...cur, tag].sort((a, b) => a.nome.localeCompare(b.nome)),
      );
      setNewTag("");
      if (aplicarEm) {
        const atual = items.find((item) => item.id === aplicarEm);
        const next = [...(atual?.tags.map((t) => t.id) ?? []), tag.id];
        await updateArquivo(aplicarEm, { tagIds: next });
        await load();
      }
      toast.success(tagsTitle === "Categorias" ? "Categoria criada." : "Tag criada.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível criar a tag.",
      );
    } finally {
      setBusy(false);
    }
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
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível abrir o PDF.",
      );
    }
  }

  async function excluir(id: string) {
    try {
      await deleteArquivo(id, entityType, entityId);
      toast.success("Documento removido.");
      onActivity?.();
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível excluir.",
      );
    }
  }

  async function zip() {
    setBusy(true);
    try {
      const { blob, filename } = await downloadArquivosZip({
        entityType,
        entityId,
        ids: selected.size ? [...selected] : undefined,
      });
      saveBlob(blob, filename);
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha ao gerar o ZIP.");
    } finally {
      setBusy(false);
    }
  }

  async function enviarEmail() {
    if (!email.trim()) {
      toast.error("Informe o e-mail.");
      return;
    }
    setBusy(true);
    try {
      const result = await shareArquivos({
        entityType,
        entityId,
        email: email.trim(),
        ids: selected.size ? [...selected] : undefined,
        all: selected.size === 0,
      });
      toast.success(
        result.method === "link"
          ? "Link enviado por e-mail."
          : "Documentos enviados por e-mail.",
      );
      setShareOpen(false);
      onActivity?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Falha no envio.");
    } finally {
      setBusy(false);
    }
  }

  async function salvarTags(id: string, next: string[]) {
    try {
      await updateArquivo(id, { tagIds: next });
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar as tags.",
      );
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
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível alterar o nome.",
      );
    }
  }

  return (
    <div
      className={cn(
        "space-y-4 rounded-2xl border border-[#E2E8EC] bg-white p-4 shadow-sm",
        over && "border-[#079ED4] bg-[#F3FAFD]",
      )}
      onDragOver={(event) => {
        if (!allowUpload) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        if (!allowUpload) return;
        event.preventDefault();
        setOver(false);
        void enviarArquivos(event.dataTransfer.files);
      }}
    >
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        {embedded ? <div /> : (
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0B3148]">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#E7F4FA] text-[#079ED4]">
            <FileText className="h-4 w-4" />
          </span>
          {title}
        </h3>
        )}
        <div className="flex flex-wrap gap-2">
          {gestor ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={SOFT_BTN}
                disabled={busy || items.length === 0}
                onClick={() => void zip()}
              >
                <Download className="mr-1 h-3.5 w-3.5" />
                Baixar todos
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={SOFT_BTN}
                disabled={items.length === 0}
                onClick={() => setShareOpen(true)}
              >
                <Mail className="mr-1 h-3.5 w-3.5" />
                E-mail
              </Button>
            </>
          ) : null}
          {showConjuge && allowUpload ? (
            <Button
              type="button"
              size="sm"
              variant={conjuge ? "default" : "outline"}
              className={conjuge ? "bg-[#079ED4] text-white hover:bg-[#05749E]" : SOFT_BTN}
              onClick={() => setConjuge((atual) => !atual)}
            >
              {conjuge ? "Proponente 2 ligado" : "Proponente 2"}
            </Button>
          ) : null}
          {allowUpload ? (
            <Button
              type="button"
              size="sm"
              className="bg-[#079ED4] text-white hover:bg-[#05749E]"
              disabled={busy}
              onClick={abrirSeletor}
            >
              {busy ? (
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="mr-1 h-3.5 w-3.5" />
              )}
              Enviar arquivo
            </Button>
          ) : null}
        </div>
      </div>
      <Input
        placeholder={tagsTitle === "Categorias" ? "Filtrar por categoria" : "Filtrar por tag"}
        value={filterTag}
        onChange={(e) => setFilterTag(e.target.value)}
        className="h-9 rounded-lg! border-[#E2E8EC] shadow-none focus-visible:border-[#079ED4] focus-visible:ring-[#D3EBF5]"
      />
      {loading ? (
        <p className="flex items-center gap-2 py-6 text-sm text-[#5C6B76]">
          <Loader2 className="h-4 w-4 animate-spin text-[#079ED4]" />
          Carregando documentos…
        </p>
      ) : visible.length === 0 ? (
        <button
          type="button"
          disabled={!allowUpload || busy}
          onClick={abrirSeletor}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[#079ED4]/30 bg-[#F3FAFD] px-4 py-10 text-center disabled:cursor-default"
        >
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-[#E7F4FA] text-[#079ED4]">
            <FileText className="h-5 w-5" />
          </span>
          <p className="text-sm font-medium text-[#0B3148]">Nenhum arquivo nesta seção</p>
          <p className="text-xs text-[#5C6B76]">
            {allowUpload
              ? tagsTitle === "Categorias"
                ? "Clique ou arraste os arquivos. Depois, altere o nome e a categoria na lista."
                : "Clique ou arraste os arquivos. Depois, altere o nome e a tag na lista."
              : "Os arquivos cadastrados no processo aparecem aqui."}
          </p>
        </button>
      ) : (
        <ul className="divide-y divide-[#E6EDF2] overflow-hidden rounded-2xl border border-[#E2E8EC]">
          {docsOrdenados.map((item, index) => (
            <Fragment key={item.id}>
            {docsConjuge.length > 0 && index === 0 ? (
              <li key="grupo-proponente" className="bg-[#F7FBFD] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#079ED4]">
                Proponente
              </li>
            ) : null}
            {docsConjuge.length > 0 && index === docsProponente.length ? (
              <li key="grupo-conjuge" className="bg-[#F7FBFD] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#079ED4]">
                Proponente 2
              </li>
            ) : null}
            <li key={item.id} className="bg-white px-3 py-3 transition hover:bg-[#F3FAFD]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  {gestor ? (
                    <input
                      type="checkbox"
                      className="mt-3 accent-[#079ED4]"
                      checked={selected.has(item.id)}
                      onChange={() => {
                        setSelected((cur) => {
                          const next = new Set(cur);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        });
                      }}
                    />
                  ) : null}
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-[#E7F4FA] text-[#079ED4]">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    {nomeEditId === item.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          value={nomeDraft}
                          autoFocus
                          onChange={(e) => setNomeDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void salvarNome(item.id);
                            }
                            if (e.key === "Escape") setNomeEditId(null);
                          }}
                          className="h-8"
                        />
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => void salvarNome(item.id)}>
                          <Check className="h-4 w-4 text-[#079ED4]" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => setNomeEditId(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex min-w-0 items-center gap-1">
                        <p className="truncate text-sm font-semibold text-[#0B3148]">{item.nome}</p>
                        {allowUpload ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0"
                            aria-label={`Alterar nome de ${item.nome}`}
                            onClick={() => {
                              setNomeEditId(item.id);
                              setNomeDraft(item.nome);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#079ED4]" />
                          </Button>
                        ) : null}
                      </div>
                    )}
                    <p className="text-xs text-[#5C6B76]">
                      {formatWhen(item.createdAt)}
                      {item.uploadedBy ? ` · ${item.uploadedBy.name}` : ""}
                      {item.bytes ? ` · ${formatBytes(item.bytes)}` : ""}
                    </p>
                    {item.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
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
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button type="button" size="sm" variant="outline" className={SOFT_BTN} onClick={() => void ver(item.id)}>
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    Ver
                  </Button>
                  <Button type="button" size="sm" variant="outline" className={SOFT_BTN} onClick={() => void baixar(item.id)}>
                    <Download className="mr-1 h-3.5 w-3.5" />
                    Baixar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={editId === item.id ? SOFT_BTN_ACTIVE : SOFT_BTN}
                    onClick={() => setEditId((cur) => (cur === item.id ? null : item.id))}
                  >
                    <Tags className="mr-1 h-3.5 w-3.5" />
                    {tagsTitle === "Categorias" ? "Categorias" : "Tags"}
                  </Button>
                  {allowUpload || (userId && item.uploadedBy?.id === userId) ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Excluir ${item.nome}`}
                      onClick={() => void excluir(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
              {editId === item.id ? (
                <div className="mt-3 space-y-2 border-t border-[#E6EDF2] pt-3">
                  <p className="text-xs text-[#5C6B76]">{tagsDescription}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tagsManuais.map((tag) => {
                      const on = item.tags.some((t) => t.id === tag.id);
                      return (
                        <TagChip
                          key={tag.id}
                          active={on}
                          onClick={() => {
                            const next = on
                              ? item.tags.filter((t) => t.id !== tag.id).map((t) => t.id)
                              : [...item.tags.map((t) => t.id), tag.id];
                            void salvarTags(item.id, next);
                          }}
                        >
                          {tag.nome}
                        </TagChip>
                      );
                    })}
                  </div>
                  {gestor ? (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        placeholder={tagsTitle === "Categorias" ? "Criar nova categoria" : "Criar nova tag"}
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void criarTag(item.id);
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className={SOFT_BTN}
                        onClick={() => void criarTag(item.id)}
                        disabled={busy}
                      >
                        <Pencil className="mr-1 h-4 w-4" />
                        Criar
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
            </Fragment>
          ))}
        </ul>
      )}

      {related && relatedItems.length > 0 ? (
        <div className="space-y-2 border-t border-primary/10 pt-3">
          <p className="text-xs font-medium text-muted-foreground">
            Relacionados a {related.label}
          </p>
          <ul className="space-y-1 text-sm">
            {relatedItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-primary/10 px-3 py-2"
              >
                <span>
                  {item.nome}{" "}
                  {item.tags.map((t) => (
                    <span
                      key={t.id}
                      className="ml-1 rounded-full border border-[#079ED4]/30 bg-[#E7F4FA] px-2 py-0.5 text-[10px] text-[#0B3148] dark:bg-[#079ED4]/15 dark:text-[#E7F4FA]"
                    >
                      {t.nome}
                    </span>
                  ))}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={SOFT_BTN}
                  onClick={() => void ver(item.id)}
                >
                  Ver
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <FormDialogShell
        open={shareOpen}
        onOpenChange={setShareOpen}
        icon={<Mail className="h-5 w-5" />}
        title="Compartilhar por e-mail"
        description="O destinatário recebe os PDFs ou um link temporário."
        footer={
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              className={SOFT_BTN}
              onClick={() => setShareOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void enviarEmail()}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-1 h-4 w-4" />
              )}
              Enviar
            </Button>
          </FormDialogActions>
        }
      >
        <FormDialogBody>
          <FormSection
            icon={<Mail className="h-4 w-4" />}
            title="Destinatário"
            description={
              selected.size
                ? `${selected.size} documento(s) selecionado(s).`
                : "Todos os documentos autorizados deste registro."
            }
          >
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@exemplo.com"
            />
          </FormSection>
        </FormDialogBody>
      </FormDialogShell>
    </div>
  );
}
