import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import {
  createCatalogItem,
  fetchCatalogos,
  updateCatalogItem,
  type CatalogItem,
  type Catalogos,
  type Stage,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/crm-comercial/configuracoes")({
  component: Page,
});

function Page() {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [error, setError] = useState("");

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
    <div className="space-y-4">
      <PageHeader
        title="Configurações"
        description="Etapas, origens, motivos de perda, atividades e objeções."
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {catalogos ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <StageList stages={catalogos.stages} onChanged={load} />
          <NamedList title="Origens" path="origens" items={catalogos.sources} onChanged={load} />
          <NamedList title="Motivos de perda" path="motivos-perda" items={catalogos.lossReasons} onChanged={load} />
          <NamedList title="Tipos de atividade" path="tipos-atividade" items={catalogos.activityTypes} onChanged={load} />
          <NamedList title="Tipos de objeção" path="tipos-objecao" items={catalogos.objectionTypes} onChanged={load} />
        </div>
      ) : null}
    </div>
  );
}

function StageList({ stages, onChanged }: { stages: Stage[]; onChanged: () => Promise<void> }) {
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nome = String(new FormData(form).get("nome") ?? "");
    try {
      await createCatalogItem("etapas", { nome, kind: "aberto" });
      form.reset();
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar a etapa.");
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 text-sm font-semibold">Etapas do funil</h2>
      <ul className="mb-3 space-y-2">
        {stages.map((stage) => (
          <li key={stage.id} className="flex items-center gap-2">
            <Input
              defaultValue={stage.nome}
              onBlur={(event) => {
                const nome = event.target.value.trim();
                if (!nome || nome === stage.nome) return;
                void updateCatalogItem("etapas", stage.id, {
                  nome,
                  cor: stage.cor,
                  ordem: stage.ordem,
                  kind: stage.kind,
                  ativo: stage.ativo,
                })
                  .then(() => onChanged())
                  .catch((err: unknown) =>
                    toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar."),
                  );
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                void updateCatalogItem("etapas", stage.id, {
                  nome: stage.nome,
                  cor: stage.cor,
                  ordem: stage.ordem,
                  kind: stage.kind,
                  ativo: !stage.ativo,
                }).then(() => onChanged())
              }
            >
              {stage.ativo ? "Desativar" : "Ativar"}
            </Button>
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={add}>
        <Input name="nome" placeholder="Nova etapa" required />
        <Button type="submit">Adicionar</Button>
      </form>
    </section>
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
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nome = String(new FormData(form).get("nome") ?? "");
    try {
      await createCatalogItem(path, { nome });
      form.reset();
      await onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar.");
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <ul className="mb-3 space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <Input
              defaultValue={item.nome}
              onBlur={(event) => {
                const nome = event.target.value.trim();
                if (!nome || nome === item.nome) return;
                void updateCatalogItem(path, item.id, { nome, ativo: item.ativo })
                  .then(() => onChanged())
                  .catch((err: unknown) =>
                    toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar."),
                  );
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                void updateCatalogItem(path, item.id, { nome: item.nome, ativo: !item.ativo }).then(() =>
                  onChanged(),
                )
              }
            >
              {item.ativo ? "Desativar" : "Ativar"}
            </Button>
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={add}>
        <Input name="nome" placeholder={`Novo item`} required />
        <Button type="submit">Adicionar</Button>
      </form>
    </section>
  );
}
