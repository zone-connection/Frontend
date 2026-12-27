import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { GripVertical, Layers, ListRestart, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { ColorSwatchButton } from "@/components/color-swatch-button";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api";
import {
  CATALOG_COLORS,
  catalogColorBadgeClass,
  catalogColorBadgeStyle,
  catalogColorName,
  catalogColorSwatchStyle,
  nextCatalogColor,
  sameCatalogColor,
} from "@/lib/catalog-colors";
import {
  createCatalogItem,
  fetchCatalogos,
  reorderEtapas,
  restoreEtapasPadrao,
  updateCatalogItem,
  type CatalogItem,
  type Catalogos,
  type Stage,
  type StageKind,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/crm-comercial/configuracoes")({
  component: Page,
});

const KIND_LABEL: Record<StageKind, string> = {
  aberto: "Aberta",
  convertido: "Convertido",
  perdido: "Perdido",
};

type Secao = "operacao" | "catalogos";
type Item = "funil" | "listas";

const MODULES: Array<{
  id: Secao;
  label: string;
  icon: typeof Layers;
  items: Array<{ id: Item; label: string }>;
}> = [
  { id: "operacao", label: "Operação", icon: Layers, items: [{ id: "funil", label: "Funil" }] },
  { id: "catalogos", label: "Catálogos", icon: Layers, items: [{ id: "listas", label: "Listas" }] },
];

function Page() {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [error, setError] = useState("");
  const [secao, setSecao] = useState<Secao>("operacao");
  const [item, setItem] = useState<Item>("funil");
  const active = MODULES.find((mod) => mod.id === secao) ?? MODULES[0];

  async function load() {
    try {
      setCatalogos(await fetchCatalogos());
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as configurações.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Operação e catálogos do CRM comercial, no mesmo formato das configurações da imobiliária."
      />
      {error ? <p className="mb-4 text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-col gap-4">
        <div className="space-y-3">
          <Tabs
            value={active.id}
            onValueChange={(value) => {
              const mod = MODULES.find((entry) => entry.id === value);
              const first = mod?.items[0];
              if (!mod || !first) return;
              setSecao(mod.id);
              setItem(first.id);
            }}
          >
            <TabsList className="h-auto w-full flex-wrap justify-start sm:w-auto">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <TabsTrigger key={mod.id} value={mod.id} className="gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    {mod.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
          <nav aria-label={active.label} className="flex flex-wrap gap-1 border-b">
            {active.items.map((entry) => {
              const selected = entry.id === item;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => setItem(entry.id)}
                  className={cn(
                    "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors",
                    selected
                      ? "border-primary font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {entry.label}
                </button>
              );
            })}
          </nav>
        </div>
        {catalogos && item === "funil" ? <FunilPanel stages={catalogos.stages} onChanged={load} /> : null}
        {catalogos && item === "listas" ? (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
              Origens, motivos de perda, tipos de atividade e tipos de objeção usados no CRM comercial.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,17.5rem),1fr))]">
              <NamedList title="Origens" path="origens" items={catalogos.sources} onChanged={load} />
              <NamedList title="Motivos de perda" path="motivos-perda" items={catalogos.lossReasons} onChanged={load} />
              <NamedList title="Tipos de atividade" path="tipos-atividade" items={catalogos.activityTypes} onChanged={load} />
              <NamedList title="Tipos de objeção" path="tipos-objecao" items={catalogos.objectionTypes} onChanged={load} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FunilPanel({ stages, onChanged }: { stages: Stage[]; onChanged: () => Promise<void> }) {
  const ordered = useMemo(() => [...stages].sort((a, b) => a.ordem - b.ordem), [stages]);
  const activeEtapas = ordered.filter((stage) => stage.ativo);
  const inactiveEtapas = ordered.filter((stage) => !stage.ativo);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<Stage | "nova" | null>(null);
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState<string>(CATALOG_COLORS[1]);
  const [kind, setKind] = useState<StageKind>("aberto");
  const [excluir, setExcluir] = useState<Stage | null>(null);
  const [restaurar, setRestaurar] = useState(false);

  function openNova() {
    setEditor("nova");
    setNome("");
    setCor(nextCatalogColor(activeEtapas.length));
    setKind("aberto");
  }

  function openEdit(stage: Stage) {
    setEditor(stage);
    setNome(stage.nome);
    setCor(stage.cor);
    setKind(stage.kind);
  }

  async function saveEtapa(event: FormEvent) {
    event.preventDefault();
    const label = nome.trim();
    if (label.length < 2) {
      toast.error("Informe o nome da etapa.");
      return;
    }
    setSaving(true);
    try {
      if (editor === "nova") {
        await createCatalogItem("etapas", { nome: label, cor, kind });
        toast.success("Etapa adicionada.");
      } else if (editor) {
        await updateCatalogItem("etapas", editor.id, {
          nome: label,
          cor,
          kind,
          ordem: editor.ordem,
          ativo: editor.ativo,
        });
        toast.success("Etapa atualizada.");
      }
      setEditor(null);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar a etapa.");
    } finally {
      setSaving(false);
    }
  }

  async function reorder(fromId: string, toId: string) {
    if (fromId === toId) return;
    const ids = ordered.map((stage) => stage.id);
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, fromId);
    setSaving(true);
    try {
      await reorderEtapas(ids);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível reordenar.");
    } finally {
      setSaving(false);
    }
  }

  async function desativar(stage: Stage) {
    setSaving(true);
    try {
      await updateCatalogItem("etapas", stage.id, {
        nome: stage.nome,
        cor: stage.cor,
        kind: stage.kind,
        ordem: stage.ordem,
        ativo: false,
      });
      toast.success("Etapa removida do funil.");
      setExcluir(null);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível remover a etapa.");
    } finally {
      setSaving(false);
    }
  }

  async function ativar(stage: Stage) {
    try {
      await updateCatalogItem("etapas", stage.id, {
        nome: stage.nome,
        cor: stage.cor,
        kind: stage.kind,
        ordem: stage.ordem,
        ativo: true,
      });
      toast.success("Etapa reativada.");
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível reativar a etapa.");
    }
  }

  async function restaurarPadrao() {
    setSaving(true);
    try {
      await restoreEtapasPadrao();
      toast.success("Etapas padrão restauradas.");
      setRestaurar(false);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível restaurar as etapas.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              <span className="truncate">Funil comercial</span>
              <Badge className="text-[10px]">Em uso</Badge>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Edite o nome, a cor, o papel e a ordem das etapas. A ordem vale no kanban.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setRestaurar(true)}>
              <ListRestart className="mr-1 h-4 w-4" />
              Restaurar padrão
            </Button>
            <Button type="button" size="sm" onClick={openNova}>
              <Plus className="mr-1 h-4 w-4" />
              Nova etapa
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Etapas</p>
              <p className="text-[11px] text-muted-foreground">Arraste para reordenar. A ordem vale no kanban e na lista.</p>
            </div>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {activeEtapas.length} {activeEtapas.length === 1 ? "etapa" : "etapas"}
            </span>
          </div>
          <div className="space-y-1.5">
            {activeEtapas.map((stage) => (
              <div
                key={stage.id}
                draggable={!saving}
                onDragStart={(event: DragEvent<HTMLDivElement>) => {
                  if ((event.target as HTMLElement).closest("button")) {
                    event.preventDefault();
                    return;
                  }
                  setDraggingId(stage.id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", stage.id);
                }}
                onDragEnd={() => setDraggingId(null)}
                onDragOver={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault();
                  const fromId = event.dataTransfer.getData("text/plain") || draggingId;
                  if (fromId) void reorder(fromId, stage.id);
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border bg-background px-2.5 py-2",
                  draggingId === stage.id && "opacity-60",
                  draggingId && draggingId !== stage.id && "ring-1 ring-primary/40",
                )}
              >
                <span className="shrink-0 cursor-grab touch-none text-muted-foreground" title="Arraste para reordenar" aria-hidden>
                  <GripVertical className="h-4 w-4" />
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-background"
                  style={catalogColorSwatchStyle(stage.cor)}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium leading-tight">{stage.nome}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{stage.slug}</p>
                </div>
                <Badge variant="secondary" className="text-[10px]">
                  {KIND_LABEL[stage.kind]}
                </Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(stage)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  disabled={saving}
                  title="Remover etapa"
                  onClick={() => setExcluir(stage)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
        {inactiveEtapas.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Etapas removidas</p>
            {inactiveEtapas.map((stage) => (
              <div key={stage.id} className="flex items-center gap-2 rounded-xl border px-2.5 py-2">
                <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{stage.nome}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void ativar(stage)}>
                  Reativar
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>

      <Dialog open={editor !== null} onOpenChange={(open) => !open && setEditor(null)}>
        <DialogContent>
          <form onSubmit={(event) => void saveEtapa(event)}>
            <DialogHeader>
              <DialogTitle>{editor === "nova" ? "Nova etapa" : "Editar etapa"}</DialogTitle>
              <DialogDescription>Nome, papel no funil e cor da coluna.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="etapa-nome">Nome</Label>
                <Input id="etapa-nome" value={nome} onChange={(event) => setNome(event.target.value)} autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label>Papel no fluxo</Label>
                <Select value={kind} onValueChange={(value) => setKind(value as StageKind)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aberto">Aberta</SelectItem>
                    <SelectItem value="convertido">Cliente convertido</SelectItem>
                    <SelectItem value="perdido">Perdido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <ColorSwatchPicker value={cor} onChange={setCor} previewLabel={nome} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditor(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(excluir)} onOpenChange={(open) => !open && setExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover etapa{excluir ? ` “${excluir.nome}”` : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              A etapa sai do funil. As imobiliárias que estavam nela voltam para a primeira etapa aberta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={saving}
              onClick={() => excluir && void desativar(excluir)}
            >
              Remover etapa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={restaurar} onOpenChange={setRestaurar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar etapas padrão?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso reativa as etapas padrão do funil comercial. As etapas que você criou continuam no fim da lista.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={() => void restaurarPadrao()}>
              Restaurar padrão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function NamedList({
  title,
  path,
  items,
  onChanged,
}: {
  title: string;
  path: string;
  items: CatalogItem[];
  onChanged: () => Promise<void>;
}) {
  const ativos = items.filter((item) => item.ativo);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogItem | null>(null);
  const [nome, setNome] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    const label = nome.trim();
    if (label.length < 2) {
      toast.error("Informe um nome.");
      return;
    }
    try {
      if (editing) await updateCatalogItem(path, editing.id, { nome: label, ativo: true });
      else await createCatalogItem(path, { nome: label });
      setOpen(false);
      setEditing(null);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
    }
  }

  async function remove(item: CatalogItem) {
    try {
      await updateCatalogItem(path, item.id, { nome: item.nome, ativo: false });
      toast.success(`"${item.nome}" desativado.`);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível desativar.");
    }
  }

  return (
    <Card className="min-w-0">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-sm">{title}</CardTitle>
        <Button
          size="sm"
          variant="outline"
          className="h-8 shrink-0"
          onClick={() => {
            setEditing(null);
            setNome("");
            setOpen(true);
          }}
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Adicionar
        </Button>
      </CardHeader>
      <CardContent className="space-y-1 pt-0">
        {ativos.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            Nenhum item cadastrado.
          </p>
        ) : (
          <div className="divide-y overflow-hidden rounded-lg border">
            {ativos.map((item) => (
              <div key={item.id} className="flex min-w-0 items-center gap-2 px-2 py-1.5 hover:bg-muted/40">
                <Badge
                  className={catalogColorBadgeClass(
                    "bg-slate-500 text-white",
                    "!h-auto min-h-6 !w-auto max-w-full flex-1 whitespace-normal break-words leading-snug",
                  )}
                  style={catalogColorBadgeStyle("bg-slate-500 text-white")}
                  title={item.nome}
                >
                  {item.nome}
                </Badge>
                <div className="ml-auto flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      setEditing(item);
                      setNome(item.nome);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => void remove(item)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar item" : `Adicionar ${title.toLowerCase()}`}</DialogTitle>
            <DialogDescription>O nome aparece nos cadastros do CRM comercial.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void save(event)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`item-${path}`}>Nome</Label>
              <Input id={`item-${path}`} value={nome} onChange={(event) => setNome(event.target.value)} autoFocus />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editing ? "Salvar" : "Adicionar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ColorSwatchPicker({
  value,
  onChange,
  previewLabel,
}: {
  value: string;
  onChange: (color: string) => void;
  previewLabel?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Label>Cor</Label>
        {previewLabel?.trim() ? (
          <Badge className={catalogColorBadgeClass(value)} style={catalogColorBadgeStyle(value)} title={previewLabel.trim()}>
            {previewLabel.trim()}
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {CATALOG_COLORS.map((color) => {
          const selected = sameCatalogColor(value, color);
          return (
            <ColorSwatchButton
              key={color}
              name={catalogColorName(color)}
              selected={selected}
              onClick={() => onChange(color)}
              className={cn(
                "h-7 w-7 rounded-full border-2 transition-transform",
                selected ? "border-foreground scale-110 ring-2 ring-foreground/20" : "border-transparent hover:scale-105",
              )}
              style={catalogColorSwatchStyle(color)}
            />
          );
        })}
      </div>
    </div>
  );
}
