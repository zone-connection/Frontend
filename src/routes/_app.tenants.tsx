import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  FormDialogActions,
  FormDialogBody,
  FormDialogShell,
  FormSection,
} from "@/components/form-dialog";
import { ApiError } from "@/lib/api";
import type { UserStatus } from "@/lib/auth";
import {
  createMetaConnection,
  createOzapConnection,
  createTenant,
  createTenantInitialAdmin,
  deleteMetaConnection,
  deleteOzapConnection,
  deleteTenant,
  deleteTenantLogo,
  purgeTenantData,
  fetchTenant,
  fetchTenants,
  populateTenantDemoData,
  resetTenantAdminPassword,
  slugifyTenantName,
  updateMetaConnection,
  updateOzapConnection,
  updateTenant,
  updateTenantAdmin,
  uploadTenantLogo,
  type PopulateDemoDataResult,
  type Tenant,
  type TenantAdminUser,
  type TenantDetail,
  type TenantMetaConnection,
  type TenantOzapConnection,
  type TenantOruloConnection,
} from "@/lib/tenants-api";
import {
  deleteTenantOruloConnection,
  updateTenantOruloConnection,
  upsertTenantOruloConnection,
} from "@/lib/orulo-api";
import {
  adminGroupEnabled,
  modulesFromTenantJson,
  modulesPresetForPlano,
  normalizeModulesForPlano,
  PLANO_LABELS,
  PLANO_MAX_USUARIOS,
  setAdminGroupEnabled,
  TENANT_MODULE_GROUPS,
  type TenantModuleKey,
  type TenantPlano,
} from "@/lib/tenant-modules";
import { cn, formatCpfCnpj } from "@/lib/utils";
import {
  FILTER_VISTA_BTN,
  FILTER_VISTA_BTN_ACTIVE,
  FILTER_VISTA_WRAP,
} from "@/lib/filter-bar";
import {
  ImageUploadField,
  assertImageFile,
} from "@/components/image-upload-field";
import { STATUS_CHIP_CLASS } from "@/lib/catalog-colors";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Building2,
  Check,
  Copy,
  DatabaseZap,
  Eraser,
  KeyRound,
  LayoutGrid,
  LayoutList,
  Link2,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { PROSPECCAO_CADASTRO_KEY } from "@/lib/prospeccao";

function formatHa(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 0) return "agora";
  const min = Math.max(1, Math.round(diff / 60000));
  if (min < 60) return `há ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return `há ${days} d`;
}

type TenantsSearch = { novo?: boolean };

export const Route = createFileRoute("/_app/tenants")({
  head: () => ({ meta: [{ title: "Clientes — Zone Connection" }] }),
  validateSearch: (search: Record<string, unknown>): TenantsSearch => {
    const raw = search.novo;
    if (raw === true || raw === "true" || raw === "1") return { novo: true };
    return {};
  },
  component: TenantsPage,
});

type TenantForm = {
  name: string;
  slug: string;
  documento: string;
  status: UserStatus;
  logoUrl: string;
  plano: TenantPlano;
  usuariosExtras: number;
  iaBotEnabled: boolean;
  isTest: boolean;
  mensalidadeVencimento: string;
  mensalidadeResponsavelEmail: string;
  modules: Record<TenantModuleKey, boolean>;
};

type TenantListFilter = "reais" | "teste" | "todos" | "inativos";

const emptyTenantForm = (): TenantForm => ({
  name: "",
  slug: "",
  documento: "",
  status: "ativo",
  logoUrl: "",
  plano: "bronze",
  usuariosExtras: 0,
  iaBotEnabled: false,
  isTest: false,
  mensalidadeVencimento: "",
  mensalidadeResponsavelEmail: "",
  modules: modulesPresetForPlano("bronze"),
});

const PLANO_CHIP: Record<TenantPlano, string> = {
  solo: "border-sky-400/50 bg-sky-500/15 text-sky-700 dark:text-sky-200",
  bronze: "border-orange-700/50 bg-orange-800/20 text-orange-800 dark:text-orange-200",
  prata: "border-slate-400/60 bg-slate-300/30 text-slate-700 dark:text-slate-100",
  ouro: "border-amber-400/70 bg-amber-400/25 text-amber-800 dark:text-amber-200",
};

function PlanoBadge({ plano }: { plano: string | null | undefined }) {
  const chave = (plano ?? "") as TenantPlano;
  const classe = PLANO_CHIP[chave];
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px]", classe)}
    >
      {PLANO_LABELS[chave] ?? plano ?? "—"}
    </Badge>
  );
}

function connectionLabels(item: Tenant): string[] {
  const labels: string[] = [];
  if (item.iaBotEnabled || item.hasOzapConnection) labels.push("IA");
  if (item.hasMetaConnection) labels.push("Meta");
  return labels;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR");
}

function TenantsPage() {
  const { novo } = Route.useSearch();
  const navigate = useNavigate();
  const [items, setItems] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [listFilter, setListFilter] = useState<TenantListFilter>("reais");
  const [vista, setVista] = useState<"cards" | "tabela">("cards");

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [tenantFormTab, setTenantFormTab] = useState("dados");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TenantForm>(emptyTenantForm());
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<TenantDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [metaPageId, setMetaPageId] = useState("");
  const [metaToken, setMetaToken] = useState("");
  const [ozapInstanceId, setOzapInstanceId] = useState("");
  const [ozapOpenaiKey, setOzapOpenaiKey] = useState("");
  const [ozapApiKey, setOzapApiKey] = useState("");
  const [ozapKeyDrafts, setOzapKeyDrafts] = useState<Record<string, string>>(
    {},
  );
  const [ozapApiKeyDrafts, setOzapApiKeyDrafts] = useState<
    Record<string, string>
  >({});
  const [ozapBusca, setOzapBusca] = useState("");
  const [ozapFocusId, setOzapFocusId] = useState<string | null>(null);
  const [oruloBusca, setOruloBusca] = useState("");
  const [oruloFocusId, setOruloFocusId] = useState<string | null>(null);
  const [oruloClientId, setOruloClientId] = useState("");
  const [oruloClientSecret, setOruloClientSecret] = useState("");
  const [savingConnection, setSavingConnection] = useState(false);

  const [savingAdmin, setSavingAdmin] = useState(false);

  const [deleteMeta, setDeleteMeta] = useState<TenantMetaConnection | null>(
    null,
  );
  const [deleteOzap, setDeleteOzap] = useState<TenantOzapConnection | null>(
    null,
  );
  const [deleteOrulo, setDeleteOrulo] = useState<TenantOruloConnection | null>(
    null,
  );
  const [deleteTenantTarget, setDeleteTenantTarget] = useState<Tenant | null>(
    null,
  );
  const [deletingTenant, setDeletingTenant] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<Tenant | null>(null);
  const [purgingTenant, setPurgingTenant] = useState(false);
  const [demoTarget, setDemoTarget] = useState<Tenant | null>(null);
  const [demoLimparAntes, setDemoLimparAntes] = useState(false);
  const [demoVolumeExtra, setDemoVolumeExtra] = useState(true);
  const [populatingDemo, setPopulatingDemo] = useState(false);
  const [demoResult, setDemoResult] = useState<PopulateDemoDataResult | null>(
    null,
  );

  const [editingAdmin, setEditingAdmin] = useState<TenantAdminUser | null>(
    null,
  );
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [editingUserCount, setEditingUserCount] = useState<number | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [pendingLogo, setPendingLogo] = useState<File | null>(null);
  const [pendingLogoPreview, setPendingLogoPreview] = useState<string | null>(
    null,
  );
  const [resettingPassword, setResettingPassword] = useState(false);
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [credentials, setCredentials] = useState<{
    name: string;
    email: string;
    password: string;
    slug: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<"email" | "password" | null>(
    null,
  );

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchTenants());
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar os tenants.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const activeItems = useMemo(
    () => items.filter((item) => item.status === "ativo"),
    [items],
  );
  const inactiveItems = useMemo(
    () => items.filter((item) => item.status !== "ativo"),
    [items],
  );
  const realCount = activeItems.filter((item) => !item.isTest).length;
  const testCount = activeItems.filter((item) => item.isTest).length;
  const visibleItems = useMemo(() => {
    if (listFilter === "inativos") return inactiveItems;
    if (listFilter === "reais")
      return activeItems.filter((item) => !item.isTest);
    if (listFilter === "teste")
      return activeItems.filter((item) => item.isTest);
    return activeItems;
  }, [activeItems, inactiveItems, listFilter]);
  const pager = useTablePager(visibleItems, listFilter);

  function clearPendingLogo() {
    setPendingLogoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setPendingLogo(null);
  }

  function rememberLogo(tenantId: string, logoUrl: string | null) {
    setForm((prev) => ({ ...prev, logoUrl: logoUrl ?? "" }));
    setItems((prev) =>
      prev.map((item) =>
        item.id === tenantId ? { ...item, logoUrl } : item,
      ),
    );
    setDetail((current) =>
      current?.id === tenantId ? { ...current, logoUrl } : current,
    );
  }

  function openCreate(nomeInicial?: string) {
    setFormMode("create");
    setEditingId(null);
    setEditingAdmin(null);
    setEditingUserCount(null);
    const base = emptyTenantForm();
    const nome = nomeInicial?.trim() ?? "";
    setForm(
      nome
        ? { ...base, name: nome, slug: slugifyTenantName(nome) }
        : base,
    );
    clearPendingLogo();
    setSlugTouched(false);
    setTenantFormTab("dados");
    setFormOpen(true);
  }

  useEffect(() => {
    const nome = sessionStorage.getItem(PROSPECCAO_CADASTRO_KEY);
    if (nome) {
      sessionStorage.removeItem(PROSPECCAO_CADASTRO_KEY);
      openCreate(nome);
    } else if (novo) {
      openCreate();
    } else {
      return;
    }
    if (novo) {
      void navigate({ to: "/tenants", search: {}, replace: true });
    }
  }, [novo, navigate]);

  async function openEdit(item: Tenant) {
    setFormMode("edit");
    setEditingId(item.id);
    setEditingAdmin(item.admin);
    setAdminName(item.admin?.name ?? "");
    setAdminEmail(item.admin?.email ?? "");
    setEditingUserCount(null);
    setTenantFormTab("dados");
    clearPendingLogo();
    setForm({
      name: item.name,
      slug: item.slug,
      documento: formatCpfCnpj(item.documento ?? ""),
      status: item.status,
      logoUrl: item.logoUrl ?? "",
      plano: item.plano ?? "bronze",
      usuariosExtras: item.usuariosExtras ?? 0,
      iaBotEnabled: Boolean(item.iaBotEnabled),
      isTest: Boolean(item.isTest),
      mensalidadeVencimento: (item.mensalidadeVencimento ?? "").slice(0, 10),
      mensalidadeResponsavelEmail: item.mensalidadeResponsavelEmail ?? "",
      modules: modulesFromTenantJson(item.modules),
    });
    setSlugTouched(true);
    setFormOpen(true);
    try {
      const detail = await fetchTenant(item.id);
      setEditingAdmin(detail.admin);
      setAdminName(detail.admin?.name ?? "");
      setAdminEmail(detail.admin?.email ?? "");
      setEditingUserCount(detail.userCount);
      rememberLogo(detail.id, detail.logoUrl);
      setForm({
        name: detail.name,
        slug: detail.slug,
        documento: formatCpfCnpj(detail.documento ?? ""),
        status: detail.status,
        logoUrl: detail.logoUrl ?? "",
        plano: detail.plano ?? "bronze",
        usuariosExtras: detail.usuariosExtras ?? 0,
        iaBotEnabled: Boolean(detail.iaBotEnabled),
        isTest: Boolean(detail.isTest),
        mensalidadeVencimento: (detail.mensalidadeVencimento ?? "").slice(0, 10),
        mensalidadeResponsavelEmail: detail.mensalidadeResponsavelEmail ?? "",
        modules: modulesFromTenantJson(detail.modules),
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar todos os dados do tenant.",
      );
    }
  }

  async function copyText(value: string, field: "email" | "password") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("Não foi possível copiar.");
    }
  }

  async function handleResetAdminPassword(password?: string) {
    if (!editingId || !editingAdmin) return;
    const chosen = password?.trim();
    setResettingPassword(true);
    try {
      const result = await resetTenantAdminPassword(editingId, chosen);
      if (result.temporaryPassword) {
        setCredentials({
          name: result.user.name,
          email: result.user.email,
          password: result.temporaryPassword,
          slug: form.slug,
        });
        toast.success("Senha temporária gerada.");
      } else {
        toast.success("Senha definida.");
      }
      setAdminNewPassword("");
      setEditingAdmin({
        ...editingAdmin,
        ...result.user,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao definir a senha.",
      );
    } finally {
      setResettingPassword(false);
    }
  }

  async function openDetail(item: Tenant) {
    setDetailOpen(true);
    setDetail(null);
    setMetaPageId("");
    setMetaToken("");
    setOzapInstanceId("");
    setOzapOpenaiKey("");
    setOzapKeyDrafts({});
    setDetailLoading(true);
    try {
      setDetail(await fetchTenant(item.id));
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar o tenant.",
      );
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  async function reloadDetail(tenantId: string) {
    setDetail(await fetchTenant(tenantId));
    await loadItems();
  }

  async function handleAddLogo(files: File[]) {
    const file = files[0];
    if (!file) return;
    const invalid = assertImageFile(file);
    if (invalid) {
      toast.error(invalid);
      return;
    }
    if (editingId && formMode === "edit") {
      setLogoBusy(true);
      try {
        const updated = await uploadTenantLogo(editingId, file);
        rememberLogo(editingId, updated.logoUrl);
        toast.success("Logo enviada.");
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível enviar a logo.",
        );
      } finally {
        setLogoBusy(false);
      }
      return;
    }
    clearPendingLogo();
    setPendingLogo(file);
    setPendingLogoPreview(URL.createObjectURL(file));
  }

  async function handleRemoveLogo() {
    if (editingId && formMode === "edit" && form.logoUrl.trim() && !pendingLogo) {
      setLogoBusy(true);
      try {
        const updated = await deleteTenantLogo(editingId);
        rememberLogo(editingId, updated.logoUrl);
        toast.success("Logo removida.");
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Não foi possível remover a logo.",
        );
      } finally {
        setLogoBusy(false);
      }
      return;
    }
    clearPendingLogo();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();

    if (name.length < 2) {
      toast.error("Informe o nome da imobiliária.");
      return;
    }
    if (formMode === "create" && !SLUG_REGEX.test(slug)) {
      toast.error(
        "Slug inválido. Use letras minúsculas, números e hífens (ex.: new-palace).",
      );
      return;
    }

    const modules = normalizeModulesForPlano(form.plano, form.modules);

    if (formMode === "create") {
      setSaving(true);
      try {
        const created = await createTenant({
          name,
          slug,
          documento: form.documento,
          status: form.status,
          plano: form.plano,
          usuariosExtras: form.usuariosExtras,
          iaBotEnabled: form.iaBotEnabled,
          isTest: form.isTest,
          modules,
        });
        let logoError: unknown = null;
        if (pendingLogo) {
          try {
            await uploadTenantLogo(created.id, pendingLogo);
          } catch (err) {
            logoError = err;
          }
          clearPendingLogo();
        }
        setFormOpen(false);
        setCredentials({
          name: created.admin.name,
          email: created.admin.email,
          password: created.temporaryPassword,
          slug: created.slug,
        });
        toast.success("Tenant criado com administrador.");
        if (logoError) {
          toast.error(
            logoError instanceof ApiError
              ? logoError.message
              : "O cliente foi criado, mas a logo não foi enviada.",
          );
        }
        await loadItems();
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Falha ao salvar o tenant.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!editingId) return;

    let nextAdmin: { name: string; email: string } | null = null;
    if (editingAdmin) {
      const nextName = adminName.trim();
      const nextEmail = adminEmail.trim().toLowerCase();
      if (nextName.length < 2) {
        toast.error("Informe o nome do administrador.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        toast.error("Informe um e-mail de login válido.");
        return;
      }
      nextAdmin = { name: nextName, email: nextEmail };
    }

    setSaving(true);
    try {
      await updateTenant(editingId, {
        name,
        documento: form.documento,
        status: form.status,
        plano: form.plano,
        usuariosExtras: form.usuariosExtras,
        iaBotEnabled: form.iaBotEnabled,
        isTest: form.isTest,
        mensalidadeVencimento: form.mensalidadeVencimento || null,
        mensalidadeResponsavelEmail: form.mensalidadeResponsavelEmail.trim(),
        modules,
      });
      if (
        editingAdmin &&
        nextAdmin &&
        (nextAdmin.name !== editingAdmin.name ||
          nextAdmin.email !== editingAdmin.email)
      ) {
        const updatedAdmin = await updateTenantAdmin(editingId, nextAdmin);
        setEditingAdmin({ ...editingAdmin, ...updatedAdmin });
      }
      toast.success("Tenant atualizado.");
      setFormOpen(false);
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Falha ao salvar o tenant.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateInitialAdmin(tenantId: string, slug: string) {
    setSavingAdmin(true);
    try {
      const result = await createTenantInitialAdmin(tenantId);
      setCredentials({
        name: result.user.name,
        email: result.user.email,
        password: result.temporaryPassword,
        slug,
      });
      if (editingId === tenantId) {
        setEditingAdmin(result.user);
        setAdminName(result.user.name);
        setAdminEmail(result.user.email);
      }
      toast.success("Administrador gerado.");
      if (detail?.id === tenantId) {
        await reloadDetail(tenantId);
      } else {
        await loadItems();
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao criar o administrador.",
      );
    } finally {
      setSavingAdmin(false);
    }
  }

  async function confirmDeleteTenant() {
    if (!deleteTenantTarget) return;
    setDeletingTenant(true);
    try {
      await deleteTenant(deleteTenantTarget.id);
      toast.success(`Tenant "${deleteTenantTarget.name}" removido.`);
      setDeleteTenantTarget(null);
      if (editingId === deleteTenantTarget.id) {
        setFormOpen(false);
      }
      if (detail?.id === deleteTenantTarget.id) {
        setDetailOpen(false);
        setDetail(null);
      }
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Falha ao remover o tenant.",
      );
    } finally {
      setDeletingTenant(false);
    }
  }

  async function confirmPurgeTenant() {
    if (!purgeTarget) return;
    setPurgingTenant(true);
    try {
      await purgeTenantData(purgeTarget.id);
      toast.success(`Dados de "${purgeTarget.name}" apagados.`);
      setPurgeTarget(null);
      if (detail?.id === purgeTarget.id) {
        await reloadDetail(purgeTarget.id);
      }
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Falha ao limpar os dados.",
      );
    } finally {
      setPurgingTenant(false);
    }
  }

  async function confirmPopulateDemo() {
    if (!demoTarget) return;
    setPopulatingDemo(true);
    try {
      const result = await populateTenantDemoData(demoTarget.id, {
        limparAntes: demoLimparAntes,
        volumeExtra: demoVolumeExtra,
      });
      setDemoTarget(null);
      setDemoLimparAntes(false);
      setDemoVolumeExtra(true);
      setDemoResult(result);
      toast.success(
        `Dados de demonstração gerados em "${result.tenantName}".`,
      );
      await loadItems();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao gerar os dados de demonstração.",
      );
    } finally {
      setPopulatingDemo(false);
    }
  }

  async function handleAddMeta(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const pageId = metaPageId.trim();
    const pageAccessToken = metaToken.trim();
    if (!pageId || !pageAccessToken) {
      toast.error("Informe page ID e page access token.");
      return;
    }

    setSavingConnection(true);
    try {
      await createMetaConnection(detail.id, { pageId, pageAccessToken });
      setMetaPageId("");
      setMetaToken("");
      toast.success("Conexão Meta adicionada.");
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao adicionar conexão Meta.",
      );
    } finally {
      setSavingConnection(false);
    }
  }

  async function handleAddOzap(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const instanceId = Number(ozapInstanceId.trim());
    if (!Number.isInteger(instanceId) || instanceId <= 0) {
      toast.error("Informe um instance ID válido.");
      return;
    }

    setSavingConnection(true);
    try {
      await createOzapConnection(detail.id, {
        instanceId,
        ...(ozapOpenaiKey.trim()
          ? { openaiApiKey: ozapOpenaiKey.trim() }
          : {}),
        ...(ozapApiKey.trim() ? { ozapApiKey: ozapApiKey.trim() } : {}),
      });
      setOzapInstanceId("");
      setOzapOpenaiKey("");
      setOzapApiKey("");
      toast.success("Conexão OZap adicionada.");
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao adicionar conexão OZap.",
      );
    } finally {
      setSavingConnection(false);
    }
  }

  async function toggleMeta(connection: TenantMetaConnection) {
    if (!detail) return;
    try {
      await updateMetaConnection(detail.id, connection.id, {
        ativo: !connection.ativo,
      });
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao atualizar conexão Meta.",
      );
    }
  }

  async function saveOzapOpenaiKey(connection: TenantOzapConnection) {
    if (!detail) return;
    const key = (ozapKeyDrafts[connection.id] ?? "").trim();
    if (!key) {
      toast.error("Cole a chave OpenAI do agente desta instância.");
      return;
    }
    setSavingConnection(true);
    try {
      await updateOzapConnection(detail.id, connection.id, {
        openaiApiKey: key,
      });
      setOzapKeyDrafts((prev) => ({ ...prev, [connection.id]: "" }));
      toast.success("Chave OpenAI salva para transcrição nesta imobiliária.");
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao salvar a chave OpenAI.",
      );
    } finally {
      setSavingConnection(false);
    }
  }

  async function saveOzapApiKey(connection: TenantOzapConnection) {
    if (!detail) return;
    const key = (ozapApiKeyDrafts[connection.id] ?? "").trim();
    if (!key) {
      toast.error("Cole a chave de API da OZap desta instância.");
      return;
    }
    setSavingConnection(true);
    try {
      await updateOzapConnection(detail.id, connection.id, {
        ozapApiKey: key,
      });
      setOzapApiKeyDrafts((prev) => ({ ...prev, [connection.id]: "" }));
      toast.success("Chave da OZap salva nesta imobiliária.");
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao salvar a chave da OZap.",
      );
    } finally {
      setSavingConnection(false);
    }
  }

  async function toggleOzap(connection: TenantOzapConnection) {
    if (!detail) return;
    try {
      await updateOzapConnection(detail.id, connection.id, {
        ativo: !connection.ativo,
      });
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao atualizar conexão OZap.",
      );
    }
  }

  async function confirmDeleteMeta() {
    if (!detail || !deleteMeta) return;
    try {
      await deleteMetaConnection(detail.id, deleteMeta.id);
      toast.success("Conexão Meta removida.");
      setDeleteMeta(null);
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao remover conexão Meta.",
      );
    }
  }

  async function handleAddOrulo(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    if (!oruloClientId.trim() || !oruloClientSecret.trim()) {
      toast.error("Informe Client ID e Secret da Órulo.");
      return;
    }
    setSavingConnection(true);
    try {
      await upsertTenantOruloConnection(detail.id, {
        clientId: oruloClientId.trim(),
        clientSecret: oruloClientSecret.trim(),
      });
      setOruloClientId("");
      setOruloClientSecret("");
      toast.success("Órulo conectada. A sincronização começou.");
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao conectar a Órulo.",
      );
    } finally {
      setSavingConnection(false);
    }
  }

  async function toggleOrulo(connection: TenantOruloConnection) {
    if (!detail) return;
    try {
      await updateTenantOruloConnection(detail.id, { ativo: !connection.ativo });
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao atualizar conexão Órulo.",
      );
    }
  }

  async function confirmDeleteOzap() {
    if (!detail || !deleteOzap) return;
    try {
      await deleteOzapConnection(detail.id, deleteOzap.id);
      toast.success("Conexão OZap removida.");
      setDeleteOzap(null);
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao remover conexão OZap.",
      );
    }
  }

  async function confirmDeleteOrulo() {
    if (!detail || !deleteOrulo) return;
    try {
      await deleteTenantOruloConnection(detail.id);
      toast.success("Conexão Órulo removida.");
      setDeleteOrulo(null);
      await reloadDetail(detail.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Falha ao remover conexão Órulo.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        description="Separe clientes reais dos ambientes de teste. Plano, documento e conexões."
        actions={
          <Button onClick={() => openCreate()}>
            <Plus className="h-4 w-4" />
            Novo cliente
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Tabs
        value={listFilter}
        onValueChange={(value) => setListFilter(value as TenantListFilter)}
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-full bg-muted p-1 sm:w-auto">
          <TabsTrigger value="reais" className="rounded-full px-4">
            Reais
            <span className="ml-1.5 text-[11px] text-muted-foreground">
              {realCount}
            </span>
          </TabsTrigger>
          <TabsTrigger value="teste" className="rounded-full px-4">
            Teste
            <span className="ml-1.5 text-[11px] text-muted-foreground">
              {testCount}
            </span>
          </TabsTrigger>
          <TabsTrigger value="todos" className="rounded-full px-4">
            Todos
            <span className="ml-1.5 text-[11px] text-muted-foreground">
              {activeItems.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="inativos" className="rounded-full px-4">
            Inativos
            <span className="ml-1.5 text-[11px] text-muted-foreground">
              {inactiveItems.length}
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
        <div className={FILTER_VISTA_WRAP}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(FILTER_VISTA_BTN, vista === "cards" && FILTER_VISTA_BTN_ACTIVE)}
            onClick={() => setVista("cards")}
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="ml-1.5">Cards</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(FILTER_VISTA_BTN, vista === "tabela" && FILTER_VISTA_BTN_ACTIVE)}
            onClick={() => setVista("tabela")}
          >
            <LayoutList className="h-4 w-4" />
            <span className="ml-1.5">Tabela</span>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 sm:p-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Carregando tenants…
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
              <Building2 className="h-10 w-10 opacity-40" />
              <p>Nenhum cliente cadastrado.</p>
              <Button variant="outline" size="sm" onClick={() => openCreate()}>
                <Plus className="h-4 w-4" />
                Criar primeiro cliente
              </Button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
              <Building2 className="h-10 w-10 opacity-40" />
              <p>
                {listFilter === "teste"
                  ? "Nenhum cliente de teste."
                  : listFilter === "inativos"
                    ? "Nenhum cliente inativo."
                    : listFilter === "reais"
                      ? "Nenhum cliente real nesta lista."
                      : "Nenhum cliente ativo nesta lista."}
              </p>
            </div>
          ) : vista === "cards" ? (
            <>
              <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {pager.pageItems.map((item) => {
                  const conexoes = connectionLabels(item);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-card p-4 shadow-sm dark:border-white/10"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt=""
                              className="h-full w-full object-contain p-0.5"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium">{item.name}</p>
                            {item.isTest ? (
                              <Badge variant="secondary" className="shrink-0 text-[10px]">
                                Teste
                              </Badge>
                            ) : null}
                          </div>
                          <code className="text-[11px] text-muted-foreground">{item.slug}</code>
                        </div>
                        <Badge
                          variant={item.status === "ativo" ? "default" : "secondary"}
                          className={STATUS_CHIP_CLASS}
                        >
                          {item.status === "ativo" ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <PlanoBadge plano={item.plano} />
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {item.documento ? formatCpfCnpj(item.documento) : "Sem documento"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {conexoes.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Sem conexão</span>
                        ) : (
                          conexoes.map((c) => (
                            <Badge key={c} variant="secondary" className="text-[10px]">
                              {c}
                            </Badge>
                          ))
                        )}
                      </div>
                      <div className="mt-auto flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" title="Conexões Meta / OZap" onClick={() => void openDetail(item)}>
                          <Link2 className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" title="Editar" onClick={() => void openEdit(item)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" title="Popular com dados de demonstração" disabled={populatingDemo} onClick={() => { setDemoLimparAntes(false); setDemoTarget(item); }}>
                          <DatabaseZap className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" title="Limpar dados" className="text-destructive hover:text-destructive" disabled={purgingTenant} onClick={() => setPurgeTarget(item)}>
                          <Eraser className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" title="Excluir" className="text-destructive hover:text-destructive" onClick={() => setDeleteTenantTarget(item)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <TablePager page={pager.page} totalPages={pager.totalPages} total={pager.total} onPageChange={pager.setPage} />
            </>
          ) : (
            <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Conexão</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[240px] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pager.pageItems.map((item) => {
                  const conexoes = connectionLabels(item);
                  return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt=""
                              className="h-full w-full object-contain p-0.5"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="font-medium truncate">{item.name}</div>
                            {item.isTest ? (
                              <Badge
                                variant="secondary"
                                className="shrink-0 text-[10px]"
                              >
                                Teste
                              </Badge>
                            ) : null}
                          </div>
                          <code className="text-[11px] text-muted-foreground">
                            {item.slug}
                          </code>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {item.documento
                        ? formatCpfCnpj(item.documento)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <PlanoBadge plano={item.plano} />
                    </TableCell>
                    <TableCell>
                      {conexoes.length === 0 ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {conexoes.map((c) => (
                            <Badge
                              key={c}
                              variant="secondary"
                              className="text-[10px]"
                            >
                              {c}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === "ativo" ? "default" : "secondary"
                        }
                        className={STATUS_CHIP_CLASS}
                        title={item.status === "ativo" ? "Ativo" : "Inativo"}
                      >
                        {item.status === "ativo" ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Conexões Meta / OZap"
                          onClick={() => void openDetail(item)}
                        >
                          <Link2 className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          onClick={() => void openEdit(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Popular com dados de demonstração"
                          disabled={populatingDemo}
                          onClick={() => {
                            setDemoLimparAntes(false);
                            setDemoTarget(item);
                          }}
                        >
                          <DatabaseZap className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Limpar dados"
                          className="text-destructive hover:text-destructive"
                          disabled={purgingTenant}
                          onClick={() => setPurgeTarget(item)}
                        >
                          <Eraser className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Excluir"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTenantTarget(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <TablePager
              page={pager.page}
              totalPages={pager.totalPages}
              total={pager.total}
              onPageChange={pager.setPage}
            />
            </>
          )}
        </CardContent>
      </Card>

      <FormDialogShell
        open={formOpen}
        onOpenChange={setFormOpen}
        icon={<Building2 className="w-5 h-5" />}
        title={formMode === "create" ? "Novo cliente" : "Editar cliente"}
        description={
          formMode === "create"
            ? "Cadastre o cliente (imobiliária), documento, plano e módulos. O admin é gerado automaticamente."
            : "Atualize documento, plano, cota, logo, módulos e o e-mail de login deste cliente."
        }
        className={
          formMode === "edit" || formMode === "create" ? "max-w-2xl" : undefined
        }
      >
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <FormDialogBody>
            <Tabs
              value={tenantFormTab}
              onValueChange={setTenantFormTab}
              className="gap-4"
            >
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
                <TabsTrigger value="dados">Dados</TabsTrigger>
                <TabsTrigger value="plano">Plano</TabsTrigger>
                <TabsTrigger value="identidade">Identidade</TabsTrigger>
                <TabsTrigger value="modulos">Módulos</TabsTrigger>
                <TabsTrigger value="admin">Admin</TabsTrigger>
              </TabsList>

              <TabsContent value="dados" className="mt-0 space-y-0">
                <FormSection title="Dados do cliente">
                  <div className="space-y-2">
                    <Label htmlFor="tenant-name">Cliente (nome)</Label>
                    <Input
                      id="tenant-name"
                      value={form.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          name,
                          slug:
                            formMode === "create" && !slugTouched
                              ? slugifyTenantName(name)
                              : prev.slug,
                        }));
                      }}
                      placeholder="New Palace"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenant-documento">Documento (CPF/CNPJ)</Label>
                    <Input
                      id="tenant-documento"
                      inputMode="numeric"
                      autoComplete="off"
                      value={form.documento}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          documento: formatCpfCnpj(e.target.value),
                        }))
                      }
                      placeholder="000.000.000-00 ou 00.000.000/0000-00"
                      maxLength={18}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenant-slug">Slug</Label>
                    <Input
                      id="tenant-slug"
                      value={form.slug}
                      disabled={formMode === "edit"}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm((prev) => ({
                          ...prev,
                          slug: e.target.value.toLowerCase(),
                        }));
                      }}
                      placeholder="new-palace"
                      required={formMode === "create"}
                    />
                    <p className="text-xs text-muted-foreground">
                      Identificador único na URL/login (ex.: new-palace).
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          status: value as UserStatus,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="inativo">Inativo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="flex items-start gap-3 rounded-lg border p-3">
                    <Checkbox
                      checked={form.isTest}
                      onCheckedChange={(checked) =>
                        setForm((prev) => ({
                          ...prev,
                          isTest: checked === true,
                        }))
                      }
                    />
                    <span className="space-y-0.5">
                      <span className="block text-sm font-medium">
                        Cliente de teste
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Aparece na aba Teste, separado dos clientes reais.
                      </span>
                    </span>
                  </label>
                </FormSection>
              </TabsContent>

              <TabsContent value="plano" className="mt-0 space-y-0">
                <FormSection title="Plano e cotas">
                  <div className="space-y-2">
                    <Label>Plano</Label>
                    <Select
                      value={form.plano}
                      onValueChange={(value) => {
                        const plano = value as TenantPlano;
                        setForm((prev) => ({
                          ...prev,
                          plano,
                          modules: modulesPresetForPlano(plano),
                          iaBotEnabled:
                            plano === "ouro" ? true : prev.iaBotEnabled,
                        }));
                      }}
                    >
                      <SelectTrigger className={cn("border", PLANO_CHIP[form.plano])}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(PLANO_LABELS) as TenantPlano[]).map(
                          (p) => (
                            <SelectItem key={p} value={p} className={PLANO_CHIP[p]}>
                              {PLANO_LABELS[p]} ({PLANO_MAX_USUARIOS[p]} users)
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Cota base: {PLANO_MAX_USUARIOS[form.plano]} usuário
                      {PLANO_MAX_USUARIOS[form.plano] === 1 ? "" : "s"}.
                      Extras liberam além do limite
                      {form.plano === "solo"
                        ? " (ex.: um assistente)."
                        : " para o admin da imobiliária."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="tenant-extras">Usuários extras</Label>
                      <Input
                        id="tenant-extras"
                        type="number"
                        min={0}
                        value={form.usuariosExtras}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            usuariosExtras: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          }))
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Limite total:{" "}
                        {PLANO_MAX_USUARIOS[form.plano] + form.usuariosExtras}
                        {editingUserCount != null
                          ? ` · ${editingUserCount} em uso`
                          : ""}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Bot de IA</Label>
                      <label className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={form.iaBotEnabled}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              iaBotEnabled: e.target.checked,
                            }))
                          }
                        />
                        Conexão com bot de IA liberada
                      </label>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tenant-mensalidade">
                        Vencimento da mensalidade
                      </Label>
                      <Input
                        id="tenant-mensalidade"
                        type="date"
                        value={form.mensalidadeVencimento}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            mensalidadeVencimento: e.target.value,
                          }))
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Um e-mail sai quando faltarem 3 dias. Atualize a data
                        depois de cada pagamento.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tenant-mensalidade-email">
                        E-mail do responsável
                      </Label>
                      <Input
                        id="tenant-mensalidade-email"
                        type="email"
                        value={form.mensalidadeResponsavelEmail}
                        placeholder="financeiro@imobiliaria.com"
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            mensalidadeResponsavelEmail: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                </FormSection>
              </TabsContent>

              <TabsContent value="identidade" className="mt-0 space-y-0">
                <FormSection title="Logo">
                  <p className="text-xs text-muted-foreground -mt-1">
                    A mesma logo do perfil da imobiliária. Se não houver
                    arquivo, o CRM usa a logo da Zone Connection.
                  </p>
                  <ImageUploadField
                    images={
                      pendingLogoPreview
                        ? [pendingLogoPreview]
                        : form.logoUrl.trim()
                          ? [form.logoUrl.trim()]
                          : []
                    }
                    max={1}
                    label="Arquivo da logo"
                    hint="JPG, PNG ou WebP, máx. 5 MB. O envio vale para a lista de clientes e para o menu da imobiliária."
                    recommendedSize="800 × 400"
                    busy={logoBusy}
                    shape="logo"
                    onAdd={(files) => void handleAddLogo(files)}
                    onRemove={() => void handleRemoveLogo()}
                  />
                </FormSection>
              </TabsContent>

              <TabsContent value="modulos" className="mt-0 space-y-0">
                <FormSection title="Módulos">
                  <p className="text-xs text-muted-foreground -mt-1">
                    {form.plano === "solo"
                      ? "Solo tem recorte fixo: CRM com Funil (sem Clientes, usuários e permissões no menu), fechamento, metas e financeiro enxuto. Usuário extra cadastra em Configurações."
                      : form.plano === "bronze"
                      ? "Bronze inclui o CRM operacional, Usuários, Configurações e um cadastro simples de vendas (sem Documentação)."
                      : form.plano === "prata"
                        ? "Prata: escolha Administrativo ou Financeiro (não os dois). Analista só com Administrativo."
                        : "Marque os módulos ativos para este tenant. Desmarcados ficam ocultos no menu."}
                  </p>
                  <div className="space-y-4">
                    {TENANT_MODULE_GROUPS.map((group) => {
                      const adminOn =
                        group.id === "administrativo" &&
                        adminGroupEnabled(form.modules);
                      const bronzeLocked =
                        form.plano === "bronze" &&
                        (group.id === "administrativo" ||
                          group.id === "financeiro");
                      const soloLocked = form.plano === "solo";
                      const prataFinanceLockedByAdmin =
                        form.plano === "prata" &&
                        group.id === "financeiro" &&
                        adminGroupEnabled(form.modules);
                      const prataAdminLockedByFinance =
                        form.plano === "prata" &&
                        group.id === "administrativo" &&
                        form.modules.financeiro === true &&
                        !adminGroupEnabled(form.modules);

                      return (
                        <div
                          key={group.id}
                          className="rounded-lg border bg-muted/20 p-3 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold">
                              {group.label}
                            </p>
                            {group.id === "administrativo" &&
                            form.plano !== "bronze" &&
                            form.plano !== "solo" ? (
                              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                                <span className="text-muted-foreground">
                                  {adminOn ? "Ativo" : "Desativado"}
                                </span>
                                <input
                                  type="checkbox"
                                  className="h-4 w-4"
                                  checked={adminOn}
                                  disabled={prataAdminLockedByFinance}
                                  onChange={(e) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      modules: normalizeModulesForPlano(
                                        prev.plano,
                                        {
                                          ...setAdminGroupEnabled(
                                            prev.modules,
                                            e.target.checked,
                                          ),
                                          ...(e.target.checked &&
                                          prev.plano === "prata"
                                            ? { financeiro: false }
                                            : {}),
                                        },
                                      ),
                                    }))
                                  }
                                />
                                <span className="font-medium">
                                  Todo o administrativo
                                </span>
                              </label>
                            ) : null}
                          </div>
                          {bronzeLocked ? (
                            <p className="text-[11px] text-muted-foreground">
                              Indisponível no plano Bronze.
                            </p>
                          ) : null}
                          {group.id === "administrativo" &&
                          !adminOn &&
                          form.plano !== "bronze" &&
                          form.plano !== "solo" ? (
                            <p className="text-[11px] text-muted-foreground">
                              Desativar o administrativo oculta estes módulos
                              (exceto Usuários e Configurações) e remove o perfil
                              Analista.
                            </p>
                          ) : null}
                          {prataFinanceLockedByAdmin ? (
                            <p className="text-[11px] text-muted-foreground">
                              Com Administrativo ativo no Prata, o Financeiro
                              fica desligado.
                            </p>
                          ) : null}
                          <div className="grid gap-2 sm:grid-cols-2 text-sm">
                            {group.modules.map((mod) => {
                              const lockedOff =
                                bronzeLocked ||
                                prataFinanceLockedByAdmin ||
                                (group.id === "administrativo" &&
                                  !adminOn &&
                                  !mod.keepOnAdminBulkOff) ||
                                (prataAdminLockedByFinance &&
                                  !mod.keepOnAdminBulkOff);
                              return (
                                <label
                                  key={mod.key}
                                  className={`flex items-center gap-2 rounded-md border px-3 py-2 ${
                                    lockedOff ||
                                    (soloLocked && group.id !== "operacoes")
                                      ? "opacity-60 bg-muted/40"
                                      : "bg-background"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      group.id === "operacoes"
                                        ? form.modules[mod.key] === true
                                        : form.modules[mod.key] !== false
                                    }
                                    disabled={
                                      lockedOff ||
                                      bronzeLocked ||
                                      (soloLocked && group.id !== "operacoes")
                                    }
                                    onChange={(e) =>
                                      setForm((prev) => {
                                        let modules = {
                                          ...prev.modules,
                                          [mod.key]: e.target.checked,
                                        } as typeof prev.modules & {
                                          muralChavesOptIn?: boolean;
                                        };
                                        if (mod.key === "muralChaves") {
                                          modules.muralChavesOptIn =
                                            e.target.checked;
                                        }
                                        if (
                                          prev.plano === "prata" &&
                                          mod.key === "financeiro" &&
                                          e.target.checked
                                        ) {
                                          modules = setAdminGroupEnabled(
                                            modules,
                                            false,
                                          );
                                          modules.financeiro = true;
                                        }
                                        return {
                                          ...prev,
                                          modules: normalizeModulesForPlano(
                                            prev.plano,
                                            modules,
                                          ),
                                        };
                                      })
                                    }
                                  />
                                  <span>{mod.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </FormSection>
              </TabsContent>

              <TabsContent value="admin" className="mt-0 space-y-0">
                {formMode === "edit" ? (
                  <FormSection title="Administrador">
                    {editingAdmin ? (
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label htmlFor="tenant-admin-name">Nome</Label>
                          <Input
                            id="tenant-admin-name"
                            value={adminName}
                            onChange={(e) => setAdminName(e.target.value)}
                            placeholder="Admin da imobiliária"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="tenant-admin-email">
                            E-mail de login
                          </Label>
                          <div className="flex items-center gap-2">
                            <Input
                              id="tenant-admin-email"
                              type="email"
                              value={adminEmail}
                              onChange={(e) =>
                                setAdminEmail(e.target.value.toLowerCase())
                              }
                              placeholder="admin@imobiliaria.com"
                              className="font-mono text-sm"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="shrink-0"
                              disabled={!adminEmail.trim()}
                              onClick={() =>
                                void copyText(adminEmail.trim(), "email")
                              }
                            >
                              {copiedField === "email" ? (
                                <Check className="w-3.5 h-3.5 mr-1" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 mr-1" />
                              )}
                              Copiar
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Este e-mail pertence só a este tenant (
                            <code className="rounded bg-muted px-1">
                              {form.slug}
                            </code>
                            ). Alterar não muda o login do cliente original.
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="tenant-admin-password">Nova senha</Label>
                          <Input
                            id="tenant-admin-password"
                            type="text"
                            autoComplete="new-password"
                            value={adminNewPassword}
                            onChange={(e) => setAdminNewPassword(e.target.value)}
                            placeholder="Mínimo 8 caracteres, com maiúscula, minúscula e número"
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              disabled={resettingPassword || adminNewPassword.trim().length < 8}
                              onClick={() => void handleResetAdminPassword(adminNewPassword)}
                            >
                              {resettingPassword ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : null}
                              Definir senha
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={resettingPassword}
                              onClick={() => void handleResetAdminPassword()}
                            >
                              Gerar senha aleatória
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                          Nenhum administrador encontrado para este cliente.
                          Gere um para liberar o login em /login (slug:{" "}
                          <code className="rounded bg-muted px-1">
                            {form.slug}
                          </code>
                          ).
                        </p>
                        <Button
                          type="button"
                          disabled={savingAdmin || !editingId}
                          onClick={() => {
                            if (!editingId) return;
                            void handleCreateInitialAdmin(editingId, form.slug);
                          }}
                        >
                          {savingAdmin ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Gerando…
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-4 w-4" />
                              Gerar administrador
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </FormSection>
                ) : (
                  <FormSection title="Administrador">
                    <p className="text-sm text-muted-foreground">
                      Ao criar o tenant, um admin é gerado automaticamente
                      (e-mail{" "}
                      <code className="rounded bg-muted px-1">
                        admin@
                        {(form.slug || "slug").replace(/-/g, "")}
                        .com
                      </code>{" "}
                      e senha temporária). As credenciais aparecem na tela
                      seguinte.
                    </p>
                  </FormSection>
                )}
              </TabsContent>
            </Tabs>
          </FormDialogBody>
          <FormDialogActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando…
                </>
              ) : formMode === "create" ? (
                "Criar tenant"
              ) : (
                "Salvar"
              )}
            </Button>
          </FormDialogActions>
        </form>
      </FormDialogShell>

      <FormDialogShell
        open={detailOpen}
        onOpenChange={setDetailOpen}
        icon={<Link2 className="w-5 h-5" />}
        title={detail ? `Conexões — ${detail.name}` : "Conexões"}
        description="Gerencie as conexões de WhatsApp e do catálogo da Órulo deste cliente."
      >
        <FormDialogBody>
          {detailLoading || !detail ? (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Carregando…
            </div>
          ) : (
            <div className="space-y-6">
              {!detail.admin && (
                <FormSection title="Administrador">
                  <p className="text-xs text-muted-foreground -mt-1">
                    Este tenant ainda não tem usuários. Gere o admin para
                    liberar o login em /login (slug:{" "}
                    <code className="rounded bg-muted px-1">{detail.slug}</code>
                    ).
                  </p>
                  <Button
                    type="button"
                    disabled={savingAdmin}
                    onClick={() =>
                      void handleCreateInitialAdmin(detail.id, detail.slug)
                    }
                  >
                    {savingAdmin ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Gerando…
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Gerar administrador
                      </>
                    )}
                  </Button>
                </FormSection>
              )}

              <form
                className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-gradient-to-r from-primary/10 via-white to-primary/5 p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
                onSubmit={(e) => void handleAddOzap(e)}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#079ED4] text-white shadow-sm">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-slate-800">
                      Nova Conexão WhatsApp
                    </p>
                    <p className="text-sm text-slate-500">
                      A chave da API OZap lê e envia as conversas desta
                      instância. Sem ela, o CRM usa a chave geral do servidor.
                      A chave OpenAI só transcreve áudios.
                    </p>
                  </div>
                </div>
                <div className="grid w-full gap-2 sm:max-w-xl sm:grid-cols-3">
                  <Input
                    id="ozap-instance"
                    value={ozapInstanceId}
                    onChange={(e) => setOzapInstanceId(e.target.value)}
                    placeholder="Instance ID"
                    inputMode="numeric"
                    className="bg-white"
                    aria-label="Instance ID"
                  />
                  <Input
                    id="ozap-api"
                    type="password"
                    autoComplete="off"
                    value={ozapApiKey}
                    onChange={(e) => setOzapApiKey(e.target.value)}
                    placeholder="Chave da API OZap"
                    className="bg-white"
                    aria-label="Chave da API OZap"
                  />
                  <Input
                    id="ozap-openai"
                    type="password"
                    autoComplete="off"
                    value={ozapOpenaiKey}
                    onChange={(e) => setOzapOpenaiKey(e.target.value)}
                    placeholder="Chave OpenAI"
                    className="bg-white"
                    aria-label="Chave OpenAI do agente"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={savingConnection}
                  className="shrink-0 rounded-full px-4"
                >
                  <Plus className="h-4 w-4" />
                  Nova Conexão
                </Button>
              </form>

              {(() => {
                const list = detail.ozapConnections ?? [];
                const q = ozapBusca.trim().toLowerCase();
                const filtered = list.filter(
                  (c) =>
                    !q ||
                    String(c.instanceId).includes(q) ||
                    `instancia ${c.instanceId}`.includes(q),
                );
                const featured =
                  list.find((c) => c.id === ozapFocusId) ??
                  list.find((c) => c.ativo) ??
                  list[0] ??
                  null;
                const algumaAtiva = list.some((c) => c.ativo);
                const atividade = featured
                  ? formatHa(featured.updatedAt)
                  : null;
                const mask = (present: boolean) =>
                  present ? "••••••••••••" : "Não cadastrada";
                return (
                  <>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <Shield className="h-4 w-4 text-[#079ED4]" />
                          Informações da Instância
                        </div>
                        {featured ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5 sm:col-span-1">
                              <Label className="text-xs text-slate-500">
                                Instância ID
                              </Label>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                                {featured.instanceId}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-500">
                                Chave da API OZap
                              </Label>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tracking-widest text-slate-600">
                                {mask(Boolean(featured.hasOzapApiKey))}
                              </div>
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                              <Label className="text-xs text-slate-500">
                                Chave OpenAI do agente
                              </Label>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tracking-widest text-slate-600">
                                {mask(Boolean(featured.hasOpenaiApiKey))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">
                            Nenhuma instância OZap vinculada.
                          </p>
                        )}
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <ShieldCheck className="h-4 w-4 text-[#079ED4]" />
                          Status da Conexão
                        </div>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                              <span
                                className={cn(
                                  "size-2.5 rounded-full",
                                  algumaAtiva ? "bg-emerald-500" : "bg-slate-300",
                                )}
                              />
                              {algumaAtiva ? "Ativa" : "Inativa"}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {algumaAtiva
                                ? "Sua conexão está funcionando normalmente."
                                : featured
                                  ? "Nenhuma instância está ativa neste cliente."
                                  : "Cadastre uma instância para conectar o WhatsApp."}
                            </p>
                          </div>
                          {atividade ? (
                            <div className="text-right">
                              <p className="text-xs text-slate-400">
                                Última atividade
                              </p>
                              <p className="text-sm font-medium text-slate-700">
                                {atividade}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            Instâncias Cadastradas
                          </p>
                          <p className="text-xs text-slate-500">
                            Selecione uma instância para ver os dados e trocar
                            as chaves.
                          </p>
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#079ED4]" />
                          <Input
                            value={ozapBusca}
                            onChange={(e) => setOzapBusca(e.target.value)}
                            placeholder="Buscar instância..."
                            className="bg-slate-50 pl-9"
                          />
                        </div>
                      </div>
                      {filtered.length === 0 ? (
                        <p className="px-5 py-8 text-sm text-slate-500">
                          {list.length === 0
                            ? "Nenhuma instância OZap vinculada."
                            : "Nenhuma instância encontrada."}
                        </p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead>Instância</TableHead>
                              <TableHead>Chaves</TableHead>
                              <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filtered.map((connection) => {
                              const selected = featured?.id === connection.id;
                              const chaves = [
                                connection.hasOzapApiKey ? "OZap" : null,
                                connection.hasOpenaiApiKey ? "OpenAI" : null,
                              ].filter(Boolean);
                              return (
                                <TableRow
                                  key={connection.id}
                                  data-state={selected ? "selected" : undefined}
                                  className="cursor-pointer"
                                  onClick={() => setOzapFocusId(connection.id)}
                                >
                                  <TableCell>
                                    <div className="flex items-center gap-3">
                                      <span
                                        className={cn(
                                          "size-2 shrink-0 rounded-full",
                                          connection.ativo
                                            ? "bg-emerald-500"
                                            : "bg-slate-300",
                                        )}
                                      />
                                      <span className="flex size-8 items-center justify-center rounded-full bg-[#079ED4]/10 text-[#079ED4]">
                                        <MessageCircle className="h-4 w-4" />
                                      </span>
                                      <span>
                                        <span className="block font-medium text-slate-800">
                                          Instância {connection.instanceId}
                                        </span>
                                        <span className="block text-xs text-slate-500">
                                          {connection.hasOzapApiKey
                                            ? "Nova chave da API OZap"
                                            : "API OZap do servidor"}
                                          {" · "}
                                          {connection.hasOpenaiApiKey
                                            ? "Nova chave OpenAI"
                                            : "Sem chave OpenAI"}
                                        </span>
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <span className="inline-flex rounded-full bg-[#E7F6FC] px-2.5 py-1 text-xs font-medium text-[#079ED4]">
                                      {chaves.length > 0
                                        ? chaves.join(" + ")
                                        : "Servidor"}
                                    </span>
                                  </TableCell>
                                  <TableCell>
                                    <div
                                      className="flex flex-wrap justify-end gap-2"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() => {
                                          void navigator.clipboard.writeText(
                                            String(connection.instanceId),
                                          );
                                          toast.success("Instance ID copiado.");
                                        }}
                                      >
                                        <Copy className="h-3.5 w-3.5" />
                                        Copiar
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() => void toggleOzap(connection)}
                                      >
                                        {connection.ativo ? "Desativar" : "Ativar"}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() => setDeleteOzap(connection)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Excluir
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() =>
                                          setOzapFocusId(
                                            selected ? null : connection.id,
                                          )
                                        }
                                      >
                                        Salvar chave
                                      </Button>
                                    </div>
                                    {selected ? (
                                      <div
                                        className="mt-3 space-y-2 text-left"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="flex flex-col gap-2 sm:flex-row">
                                          <Input
                                            type="password"
                                            autoComplete="off"
                                            placeholder={
                                              connection.hasOzapApiKey
                                                ? "Nova chave da API OZap"
                                                : "Chave da API OZap"
                                            }
                                            value={
                                              ozapApiKeyDrafts[connection.id] ??
                                              ""
                                            }
                                            onChange={(e) =>
                                              setOzapApiKeyDrafts((prev) => ({
                                                ...prev,
                                                [connection.id]: e.target.value,
                                              }))
                                            }
                                          />
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={savingConnection}
                                            onClick={() =>
                                              void saveOzapApiKey(connection)
                                            }
                                          >
                                            Salvar API
                                          </Button>
                                        </div>
                                        <div className="flex flex-col gap-2 sm:flex-row">
                                          <Input
                                            type="password"
                                            autoComplete="off"
                                            placeholder={
                                              connection.hasOpenaiApiKey
                                                ? "Nova chave OpenAI"
                                                : "sk-... do agente"
                                            }
                                            value={
                                              ozapKeyDrafts[connection.id] ?? ""
                                            }
                                            onChange={(e) =>
                                              setOzapKeyDrafts((prev) => ({
                                                ...prev,
                                                [connection.id]: e.target.value,
                                              }))
                                            }
                                          />
                                          <Button
                                            type="button"
                                            size="sm"
                                            disabled={savingConnection}
                                            onClick={() =>
                                              void saveOzapOpenaiKey(connection)
                                            }
                                          >
                                            Salvar chave
                                          </Button>
                                        </div>
                                      </div>
                                    ) : null}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </>
                );
              })()}

              <form
                className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-gradient-to-r from-primary/10 via-white to-primary/5 p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
                onSubmit={(e) => void handleAddOrulo(e)}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#079ED4] text-white shadow-sm">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-slate-800">
                      Nova Conexão Órulo
                    </p>
                    <p className="text-sm text-slate-500">
                      O Client ID e o Client Secret vinculam o catálogo da
                      Órulo a este cliente. A sincronização começa ao salvar.
                    </p>
                  </div>
                </div>
                <div className="grid w-full gap-2 sm:max-w-md sm:grid-cols-2">
                  <Input
                    id="orulo-client"
                    value={oruloClientId}
                    onChange={(e) => setOruloClientId(e.target.value)}
                    placeholder="Client ID"
                    className="bg-white"
                    aria-label="Client ID"
                  />
                  <Input
                    id="orulo-secret"
                    type="password"
                    value={oruloClientSecret}
                    onChange={(e) => setOruloClientSecret(e.target.value)}
                    placeholder="Client Secret"
                    className="bg-white"
                    aria-label="Client Secret"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={savingConnection}
                  className="shrink-0 rounded-full px-4"
                >
                  <Plus className="h-4 w-4" />
                  Nova Conexão
                </Button>
              </form>

              {(() => {
                const list = detail.oruloConnections ?? [];
                const q = oruloBusca.trim().toLowerCase();
                const filtered = list.filter(
                  (c) => !q || c.clientId.toLowerCase().includes(q),
                );
                const featured =
                  list.find((c) => c.id === oruloFocusId) ??
                  list.find((c) => c.ativo) ??
                  list[0] ??
                  null;
                const algumaAtiva = list.some((c) => c.ativo);
                const atividade = featured
                  ? formatHa(featured.updatedAt)
                  : null;
                return (
                  <>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <Shield className="h-4 w-4 text-[#079ED4]" />
                          Informações da Órulo
                        </div>
                        {featured ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-500">
                                Client ID
                              </Label>
                              <div className="truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                                {featured.clientId}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-500">
                                Client Secret
                              </Label>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tracking-widest text-slate-600">
                                ••••••••••••
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">
                            Nenhuma credencial Órulo vinculada.
                          </p>
                        )}
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <ShieldCheck className="h-4 w-4 text-[#079ED4]" />
                          Status da Conexão
                        </div>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                              <span
                                className={cn(
                                  "size-2.5 rounded-full",
                                  algumaAtiva
                                    ? "bg-emerald-500"
                                    : "bg-slate-300",
                                )}
                              />
                              {featured?.syncing
                                ? "Sincronizando"
                                : algumaAtiva
                                  ? "Ativa"
                                  : "Inativa"}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {featured?.lastError
                                ? featured.lastError
                                : featured?.syncing
                                  ? "O catálogo está sendo sincronizado."
                                  : algumaAtiva
                                    ? "Sua conexão está funcionando normalmente."
                                    : featured
                                      ? "A credencial Órulo está inativa."
                                      : "Cadastre o Client ID para conectar o catálogo."}
                            </p>
                          </div>
                          {atividade ? (
                            <div className="text-right">
                              <p className="text-xs text-slate-400">
                                Última atividade
                              </p>
                              <p className="text-sm font-medium text-slate-700">
                                {atividade}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            Credenciais Cadastradas
                          </p>
                          <p className="text-xs text-slate-500">
                            Selecione uma credencial para ver os dados.
                          </p>
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#079ED4]" />
                          <Input
                            value={oruloBusca}
                            onChange={(e) => setOruloBusca(e.target.value)}
                            placeholder="Buscar credencial..."
                            className="bg-slate-50 pl-9"
                          />
                        </div>
                      </div>
                      {filtered.length === 0 ? (
                        <p className="px-5 py-8 text-sm text-slate-500">
                          {list.length === 0
                            ? "Nenhuma credencial Órulo vinculada."
                            : "Nenhuma credencial encontrada."}
                        </p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead>Credencial</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filtered.map((connection) => {
                              const selected = featured?.id === connection.id;
                              return (
                                <TableRow
                                  key={connection.id}
                                  data-state={selected ? "selected" : undefined}
                                  className="cursor-pointer"
                                  onClick={() => setOruloFocusId(connection.id)}
                                >
                                  <TableCell>
                                    <div className="flex items-center gap-3">
                                      <span
                                        className={cn(
                                          "size-2 shrink-0 rounded-full",
                                          connection.ativo
                                            ? "bg-emerald-500"
                                            : "bg-slate-300",
                                        )}
                                      />
                                      <span className="flex size-8 items-center justify-center rounded-full bg-[#079ED4]/10 text-[#079ED4]">
                                        <Building2 className="h-4 w-4" />
                                      </span>
                                      <span className="min-w-0">
                                        <span className="block truncate font-medium text-slate-800">
                                          {connection.clientId}
                                        </span>
                                        <span className="block text-xs text-slate-500">
                                          {connection.syncing
                                            ? "Sincronizando catálogo"
                                            : connection.lastError
                                              ? connection.lastError
                                              : "Catálogo da Órulo"}
                                        </span>
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <span className="inline-flex rounded-full bg-[#E7F6FC] px-2.5 py-1 text-xs font-medium text-[#079ED4]">
                                      {connection.ativo ? "Ativa" : "Inativa"}
                                    </span>
                                  </TableCell>
                                  <TableCell>
                                    <div
                                      className="flex flex-wrap justify-end gap-2"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() => {
                                          void navigator.clipboard.writeText(
                                            connection.clientId,
                                          );
                                          toast.success("Client ID copiado.");
                                        }}
                                      >
                                        <Copy className="h-3.5 w-3.5" />
                                        Copiar
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() =>
                                          void toggleOrulo(connection)
                                        }
                                      >
                                        {connection.ativo
                                          ? "Desativar"
                                          : "Ativar"}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="rounded-full"
                                        onClick={() =>
                                          setDeleteOrulo(connection)
                                        }
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Excluir
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </FormDialogBody>
        <FormDialogActions>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDetailOpen(false)}
          >
            Fechar
          </Button>
        </FormDialogActions>
      </FormDialogShell>

      <FormDialogShell
        open={!!credentials}
        onOpenChange={(o) => !o && setCredentials(null)}
        icon={<KeyRound className="w-5 h-5" />}
        title="Credenciais do administrador"
        description={
          credentials
            ? `Anote e entregue a ${credentials.name}. A senha só aparece agora.`
            : undefined
        }
      >
        {credentials && (
          <>
            <FormDialogBody>
              <FormSection
                icon={<Shield className="w-3.5 h-3.5 text-primary" />}
                title="Acesso do admin"
              >
                <div className="space-y-3">
                  <div className="rounded-lg border bg-muted/30 p-3 space-y-1">
                    <div className="text-[11px] text-muted-foreground">
                      E-mail
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-sm break-all">
                        {credentials.email}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() =>
                          void copyText(credentials.email, "email")
                        }
                      >
                        {copiedField === "email" ? (
                          <Check className="w-3.5 h-3.5 mr-1" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 mr-1" />
                        )}
                        Copiar
                      </Button>
                    </div>
                  </div>
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-1">
                    <div className="text-[11px] text-muted-foreground">
                      Senha temporária
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-sm font-semibold tracking-wide break-all">
                        {credentials.password}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() =>
                          void copyText(credentials.password, "password")
                        }
                      >
                        {copiedField === "password" ? (
                          <Check className="w-3.5 h-3.5 mr-1" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 mr-1" />
                        )}
                        Copiar
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Login em /login com este e-mail. Slug opcional:{" "}
                    <code className="rounded bg-muted px-1">
                      {credentials.slug}
                    </code>
                  </p>
                </div>
              </FormSection>
            </FormDialogBody>
            <FormDialogActions hint="Peça ao admin para trocar a senha no perfil após o login.">
              <Button type="button" onClick={() => setCredentials(null)}>
                Entendi
              </Button>
            </FormDialogActions>
          </>
        )}
      </FormDialogShell>

      <AlertDialog
        open={Boolean(deleteTenantTarget)}
        onOpenChange={(open) =>
          !open && !deletingTenant && setDeleteTenantTarget(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tenant?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso remove permanentemente{" "}
              <strong>{deleteTenantTarget?.name}</strong> (
              <code>{deleteTenantTarget?.slug}</code>), incluindo usuários,
              leads, conexões Meta/OZap e demais dados vinculados. Esta ação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingTenant}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingTenant}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmDeleteTenant();
              }}
            >
              {deletingTenant ? "Excluindo…" : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(purgeTarget)}
        onOpenChange={(open) => !open && !purgingTenant && setPurgeTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar todos os dados?</AlertDialogTitle>
            <AlertDialogDescription>
              Apaga leads, imóveis, financeiro, funis e qualquer outro dado de{" "}
              <strong>{purgeTarget?.name}</strong> (
              <code>{purgeTarget?.slug}</code>), menos o administrador. O
              cadastro da imobiliária e as integrações conectadas permanecem:
              Meta, OZap, Órulo, Grupo ZAP e a API. Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={purgingTenant}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={purgingTenant}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmPurgeTenant();
              }}
            >
              {purgingTenant ? "Limpando…" : "Limpar dados"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(demoTarget)}
        onOpenChange={(open) => !open && !populatingDemo && setDemoTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Popular com dados de demonstração?</AlertDialogTitle>
            <AlertDialogDescription>
              Gera uma operação fictícia completa em{" "}
              <strong>{demoTarget?.name}</strong> (
              <code>{demoTarget?.slug}</code>): usuários (gerentes, corretores,
              analista e trainee), equipes, funil, catálogos, construtoras,
              empreendimentos, leads e clientes em todas as etapas, leads
              perdidos, triagem, documentações, propostas, análises, agenda,
              metas, notificações, treinamento e financeiro (títulos, despesas,
              recebimentos e comissões).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
            <Checkbox
              checked={demoLimparAntes}
              disabled={populatingDemo}
              onCheckedChange={(checked) =>
                setDemoLimparAntes(checked === true)
              }
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">
                Limpar os dados atuais antes de gerar
              </span>
              <span className="block text-xs text-muted-foreground">
                Apaga leads, imóveis, agenda, documentações, financeiro e os
                usuários de demonstração deste cliente. O admin e os usuários
                reais, o funil e as conexões são mantidos. Sem marcar, os dados
                novos são apenas somados (registros já existentes são
                reaproveitados).
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
            <Checkbox
              checked={demoVolumeExtra}
              disabled={populatingDemo}
              onCheckedChange={(checked) =>
                setDemoVolumeExtra(checked === true)
              }
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">
                Gerar 75% a mais de dados
              </span>
              <span className="block text-xs text-muted-foreground">
                Acrescenta cerca de um terço a mais de leads, imóveis,
                construtoras, agenda, documentações, propostas e financeiro
                para a demonstração ficar mais cheia.
              </span>
            </span>
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={populatingDemo}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={populatingDemo}
              onClick={(e) => {
                e.preventDefault();
                void confirmPopulateDemo();
              }}
            >
              {populatingDemo ? "Gerando…" : "Gerar dados"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <FormDialogShell
        open={Boolean(demoResult)}
        onOpenChange={(o) => !o && setDemoResult(null)}
        icon={<Sparkles className="w-5 h-5" />}
        title="Dados de demonstração gerados"
        description={
          demoResult
            ? `${demoResult.tenantName} (${demoResult.slug}) já está com uma operação fictícia completa.`
            : undefined
        }
      >
        {demoResult && (
          <>
            <FormDialogBody>
              <FormSection
                icon={<DatabaseZap className="w-3.5 h-3.5 text-primary" />}
                title="Registros criados"
              >
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      ["Usuários", demoResult.counts.usuarios],
                      ["Equipes", demoResult.counts.equipes],
                      ["Catálogos", demoResult.counts.catalogItems],
                      ["Localidades", demoResult.counts.localidades],
                      ["Construtoras", demoResult.counts.construtoras],
                      ["Empreendimentos", demoResult.counts.empreendimentos],
                      ["Leads e clientes", demoResult.counts.leads],
                      ["Triagens", demoResult.counts.triagens],
                      ["Documentações", demoResult.counts.documentacoes],
                      ["Propostas", demoResult.counts.propostas],
                      ["Análises", demoResult.counts.analises],
                      ["Agendamentos", demoResult.counts.agendamentos],
                      ["Tarefas", demoResult.counts.tarefas ?? 0],
                      ["Metas", demoResult.counts.metas],
                      ["Notificações", demoResult.counts.notificacoes],
                      ["Treinamento", demoResult.counts.treinamentos],
                      ["Financeiro", demoResult.counts.financeiro],
                      ["Proprietários", demoResult.counts.proprietarios ?? 0],
                      ["Imóveis (captação)", demoResult.counts.imoveis ?? 0],
                      ["Captações", demoResult.counts.captacoes ?? 0],
                      [
                        "Interessados (usados)",
                        demoResult.counts.interessadosUsados ?? 0,
                      ],
                      ["Vendas de usados", demoResult.counts.vendasUsados ?? 0],
                      ["Presenças", demoResult.counts.presencas ?? 0],
                      ["Mural de chaves", demoResult.counts.muralChaves ?? 0],
                      [
                        "Vínculos proposta × imóvel",
                        demoResult.counts.vinculosProposta ?? 0,
                      ],
                      [
                        "Corretores parceiros",
                        demoResult.counts.corretoresParceiros ?? 0,
                      ],
                      ["Parcerias", demoResult.counts.parcerias ?? 0],
                      ["Pós-vendas", demoResult.counts.posVendas ?? 0],
                      ["Funcionários", demoResult.counts.funcionarios ?? 0],
                      ["Lembretes", demoResult.counts.lembretes ?? 0],
                      ["Processos", demoResult.counts.processos ?? 0],
                      ["Vendas cadastradas", demoResult.counts.cadastroVendas ?? 0],
                    ] as [string, number][]
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg border bg-muted/30 px-3 py-2"
                    >
                      <div className="text-lg font-semibold tabular-nums">
                        {value}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {label}
                      </div>
                    </div>
                  ))}
                </div>
              </FormSection>

              <FormSection
                icon={<KeyRound className="w-3.5 h-3.5 text-primary" />}
                title="Acessos de demonstração"
              >
                <div className="space-y-3">
                  <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                    Senha de todas as contas de demonstração:{" "}
                    <code className="font-semibold">
                      {demoResult.senhaPadrao}
                    </code>
                    {(demoResult.counts.proprietarios ?? 0) > 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Portal do proprietário: donos com acesso (ex.: Lúcia
                        Andrade, Sandra Pires, Carlos Bezerra) entram com o
                        e-mail cadastrado e a mesma senha. Há sugestões e
                        cancelamentos pelo portal, visitas, propostas e
                        checklist de documentos nos usados.
                      </p>
                    ) : null}
                    {(demoResult.counts.parcerias ?? 0) > 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Portal do corretor parceiro:{" "}
                        <code>
                          parceiro.renata.{demoResult.slug}@example.com
                        </code>{" "}
                        (parceria ativa) e{" "}
                        <code>
                          parceiro.marcos.{demoResult.slug}@example.com
                        </code>{" "}
                        (convite), com a mesma senha.
                      </p>
                    ) : null}
                  </div>
                  {demoResult.usuariosExtrasLiberados > 0 && (
                    <p className="text-xs text-muted-foreground">
                      A cota do plano foi ampliada em{" "}
                      {demoResult.usuariosExtrasLiberados} usuário(s) extra(s)
                      para caber a equipe de demonstração. Ajuste em Editar
                      cliente → Plano se quiser voltar ao limite original.
                    </p>
                  )}
                  {demoResult.usuariosCriados.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      As contas de demonstração já existiam e tiveram a senha
                      redefinida para a senha acima.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {demoResult.usuariosCriados.map((u) => (
                        <li
                          key={u.email}
                          className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                        >
                          <span className="min-w-0">
                            <span className="font-medium">{u.name}</span>
                            <code className="ml-2 break-all text-muted-foreground">
                              {u.email}
                            </code>
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            {u.role}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </FormSection>
            </FormDialogBody>
            <FormDialogActions>
              <Button type="button" onClick={() => setDemoResult(null)}>
                Fechar
              </Button>
            </FormDialogActions>
          </>
        )}
      </FormDialogShell>

      <AlertDialog
        open={Boolean(deleteMeta)}
        onOpenChange={(open) => !open && setDeleteMeta(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover conexão Meta?</AlertDialogTitle>
            <AlertDialogDescription>
              A página {deleteMeta?.pageId} deixará de enviar leads para este
              tenant.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDeleteMeta()}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteOzap)}
        onOpenChange={(open) => !open && setDeleteOzap(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover conexão OZap?</AlertDialogTitle>
            <AlertDialogDescription>
              A instância {deleteOzap?.instanceId} deixará de enviar leads para
              este tenant.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDeleteOzap()}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteOrulo)}
        onOpenChange={(open) => !open && setDeleteOrulo(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover conexão Órulo?</AlertDialogTitle>
            <AlertDialogDescription>
              Os empreendimentos já importados permanecem no catálogo. Novas
              atualizações deixam de chegar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDeleteOrulo()}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
