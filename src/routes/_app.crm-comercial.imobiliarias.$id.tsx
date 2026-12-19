import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FILTER_NATIVE } from "@/lib/filter-bar";
import { ApiError } from "@/lib/api";
import {
  createContato,
  createInteracao,
  createObjecao,
  deleteContato,
  deleteEmpresa,
  fetchCatalogos,
  fetchEmpresa,
  formatDateTime,
  INTERACAO_LABEL,
  moveOportunidade,
  POTENCIAL_LABEL,
  updateContato,
  updateEmpresa,
  type Catalogos,
  type CompanyDetail,
  type Contact,
  type Potencial,
} from "@/lib/crm-comercial-api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/crm-comercial/imobiliarias/$id")({
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [error, setError] = useState("");
  const [contact, setContact] = useState({
    nome: "",
    cargo: "",
    telefone: "",
    whatsapp: "",
    email: "",
    observacoes: "",
    principal: false,
    decisor: false,
  });
  const [editingContact, setEditingContact] = useState<string | null>(null);
  const [interacao, setInteracao] = useState({
    tipo: "primeiro_contato",
    descricao: "",
    ocorreuEm: "",
    contactId: "",
  });
  const [objecao, setObjecao] = useState({ descricao: "", observacoes: "", typeId: "", contactId: "" });
  const [stageId, setStageId] = useState("");
  const [lossReasonId, setLossReasonId] = useState("");
  const [justificativa, setJustificativa] = useState("");

  async function load() {
    try {
      const [detail, cats] = await Promise.all([fetchEmpresa(id), fetchCatalogos()]);
      setCompany(detail);
      setCatalogos(cats);
      setStageId(detail.oportunidade?.stage.id ?? "");
      setJustificativa(detail.oportunidade?.semProximaAcao ?? "");
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível abrir a imobiliária.");
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!company) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await updateEmpresa(id, {
        nome: String(data.get("nome") ?? ""),
        cnpj: String(data.get("cnpj") ?? ""),
        cidade: String(data.get("cidade") ?? ""),
        estado: String(data.get("estado") ?? ""),
        site: String(data.get("site") ?? ""),
        instagram: String(data.get("instagram") ?? ""),
        qtdCorretores: data.get("qtdCorretores") ? Number(data.get("qtdCorretores")) : null,
        sistemaAtual: String(data.get("sistemaAtual") ?? ""),
        sourceId: String(data.get("sourceId") ?? "") || null,
        potencial: String(data.get("potencial") ?? "medio"),
        interesse: String(data.get("interesse") ?? "medio"),
        observacoes: String(data.get("observacoes") ?? ""),
        semProximaAcao: justificativa,
      });
      toast.success("Cadastro atualizado.");
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar.");
    }
  }

  async function saveContact(event: FormEvent) {
    event.preventDefault();
    try {
      if (editingContact) await updateContato(editingContact, contact);
      else await createContato(id, contact);
      toast.success("Contato salvo.");
      setEditingContact(null);
      setContact({
        nome: "",
        cargo: "",
        telefone: "",
        whatsapp: "",
        email: "",
        observacoes: "",
        principal: false,
        decisor: false,
      });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível salvar o contato.");
    }
  }

  function editContact(item: Contact) {
    setEditingContact(item.id);
    setContact({
      nome: item.nome,
      cargo: item.cargo,
      telefone: item.telefone,
      whatsapp: item.whatsapp,
      email: item.email,
      observacoes: item.observacoes,
      principal: item.principal,
      decisor: item.decisor,
    });
  }

  async function saveInteracao(event: FormEvent) {
    event.preventDefault();
    try {
      await createInteracao(id, {
        tipo: interacao.tipo,
        descricao: interacao.descricao,
        ocorreuEm: interacao.ocorreuEm ? new Date(interacao.ocorreuEm).toISOString() : undefined,
        contactId: interacao.contactId || null,
      });
      toast.success("Interação registrada.");
      setInteracao({ tipo: "primeiro_contato", descricao: "", ocorreuEm: "", contactId: "" });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível registrar.");
    }
  }

  async function saveObjecao(event: FormEvent) {
    event.preventDefault();
    try {
      await createObjecao(id, {
        descricao: objecao.descricao,
        observacoes: objecao.observacoes,
        typeId: objecao.typeId || null,
        contactId: objecao.contactId || null,
      });
      toast.success("Objeção registrada.");
      setObjecao({ descricao: "", observacoes: "", typeId: "", contactId: "" });
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível registrar a objeção.");
    }
  }

  async function changeStage() {
    if (!company?.oportunidade) return;
    const target = catalogos?.stages.find((item) => item.id === stageId);
    try {
      await moveOportunidade(company.oportunidade.id, {
        stageId,
        lossReasonId: target?.kind === "perdido" ? lossReasonId || null : null,
        semProximaAcao: justificativa,
      });
      toast.success("Etapa atualizada.");
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível mover a etapa.");
    }
  }

  async function removeCompany() {
    if (!window.confirm("Excluir esta imobiliária e o histórico comercial dela?")) return;
    try {
      await deleteEmpresa(id);
      toast.success("Imobiliária excluída.");
      window.location.href = "/crm-comercial/imobiliarias";
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível excluir.");
    }
  }

  const target = catalogos?.stages.find((item) => item.id === stageId);

  return (
    <div className="space-y-5">
      <PageHeader
        title={company.nome}
        description={`${company.cidade || "Cidade não informada"}${company.estado ? `/${company.estado}` : ""}`}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/crm-comercial/imobiliarias">Voltar</Link>
            </Button>
            <Button type="button" variant="destructive" onClick={() => void removeCompany()}>
              Excluir
            </Button>
          </div>
        }
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Cadastro</h2>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={saveCompany}>
            <Labeled name="nome" label="Nome" defaultValue={company.nome} />
            <Labeled name="cnpj" label="CNPJ" defaultValue={company.cnpj ?? ""} />
            <Labeled name="cidade" label="Cidade" defaultValue={company.cidade} />
            <Labeled name="estado" label="Estado" defaultValue={company.estado} />
            <Labeled name="site" label="Site" defaultValue={company.site} />
            <Labeled name="instagram" label="Instagram" defaultValue={company.instagram} />
            <Labeled
              name="qtdCorretores"
              label="Corretores"
              defaultValue={company.qtdCorretores?.toString() ?? ""}
            />
            <Labeled name="sistemaAtual" label="Sistema atual" defaultValue={company.sistemaAtual} />
            <div>
              <Label>Origem</Label>
              <select name="sourceId" className={FILTER_NATIVE} defaultValue={company.source?.id ?? ""}>
                <option value="">Sem origem</option>
                {catalogos?.sources.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Potencial</Label>
              <select name="potencial" className={FILTER_NATIVE} defaultValue={company.potencial}>
                {(["baixo", "medio", "alto"] as Potencial[]).map((item) => (
                  <option key={item} value={item}>
                    {POTENCIAL_LABEL[item]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Interesse</Label>
              <select name="interesse" className={FILTER_NATIVE} defaultValue={company.interesse}>
                {(["baixo", "medio", "alto"] as Potencial[]).map((item) => (
                  <option key={item} value={item}>
                    {POTENCIAL_LABEL[item]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label>Observações</Label>
              <Textarea name="observacoes" defaultValue={company.observacoes} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Salvar cadastro</Button>
            </div>
          </form>
        </div>
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Negociação</h2>
          <p className="text-sm">Etapa: {company.oportunidade?.stage.nome ?? "—"}</p>
          <p className="text-sm">Potencial: {POTENCIAL_LABEL[company.potencial]}</p>
          <p className="text-sm">Origem: {company.source?.nome ?? "—"}</p>
          <p className="text-sm">Sistema: {company.sistemaAtual || "—"}</p>
          <p className="text-sm">
            Responsável: {company.oportunidade?.responsavel?.name ?? "—"}
          </p>
          <Label>Mover etapa</Label>
          <select className={FILTER_NATIVE} value={stageId} onChange={(e) => setStageId(e.target.value)}>
            {catalogos?.stages.filter((item) => item.ativo).map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
          {target?.kind === "perdido" ? (
            <select
              className={FILTER_NATIVE}
              value={lossReasonId}
              onChange={(e) => setLossReasonId(e.target.value)}
            >
              <option value="">Motivo da perda</option>
              {catalogos?.lossReasons.filter((item) => item.ativo).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          ) : null}
          <div>
            <Label>Justificativa sem próxima ação</Label>
            <Input value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
          </div>
          <Button type="button" onClick={() => void changeStage()}>
            Atualizar etapa
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold">Contatos</h2>
        <ul className="mb-4 space-y-2">
          {company.contatos.length === 0 ? (
            <li className="text-sm text-muted-foreground">Nenhum contato.</li>
          ) : (
            company.contatos.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                <div>
                  <strong>{item.nome}</strong>
                  {item.principal ? " · principal" : ""}
                  {item.decisor ? " · decisor" : ""}
                  <div className="text-muted-foreground">
                    {[item.cargo, item.whatsapp || item.telefone, item.email].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => editContact(item)}>
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void deleteContato(item.id)
                        .then(() => load())
                        .catch((err: unknown) =>
                          toast.error(err instanceof ApiError ? err.message : "Não foi possível remover."),
                        )
                    }
                  >
                    Remover
                  </Button>
                </div>
              </li>
            ))
          )}
        </ul>
        <form className="grid gap-2 sm:grid-cols-2" onSubmit={saveContact}>
          <Input placeholder="Nome" required value={contact.nome} onChange={(e) => setContact({ ...contact, nome: e.target.value })} />
          <Input placeholder="Cargo" value={contact.cargo} onChange={(e) => setContact({ ...contact, cargo: e.target.value })} />
          <Input placeholder="Telefone" value={contact.telefone} onChange={(e) => setContact({ ...contact, telefone: e.target.value })} />
          <Input placeholder="WhatsApp" value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} />
          <Input placeholder="E-mail" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
          <Input placeholder="Observações" value={contact.observacoes} onChange={(e) => setContact({ ...contact, observacoes: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={contact.principal} onChange={(e) => setContact({ ...contact, principal: e.target.checked })} />
            Contato principal
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={contact.decisor} onChange={(e) => setContact({ ...contact, decisor: e.target.checked })} />
            Responsável pela decisão
          </label>
          <Button type="submit">{editingContact ? "Salvar contato" : "Adicionar contato"}</Button>
        </form>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">Histórico</h2>
          <form className="mb-4 space-y-2" onSubmit={saveInteracao}>
            <select className={FILTER_NATIVE} value={interacao.tipo} onChange={(e) => setInteracao({ ...interacao, tipo: e.target.value })}>
              {Object.entries(INTERACAO_LABEL)
                .filter(([key]) => !["etapa", "atividade", "objecao", "cadastro"].includes(key))
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
            <Textarea
              required
              placeholder="Descrição"
              value={interacao.descricao}
              onChange={(e) => setInteracao({ ...interacao, descricao: e.target.value })}
            />
            <Input
              type="datetime-local"
              value={interacao.ocorreuEm}
              onChange={(e) => setInteracao({ ...interacao, ocorreuEm: e.target.value })}
            />
            <select className={FILTER_NATIVE} value={interacao.contactId} onChange={(e) => setInteracao({ ...interacao, contactId: e.target.value })}>
              <option value="">Contato relacionado</option>
              {company.contatos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
            <Button type="submit">Registrar interação</Button>
          </form>
          <ol className="space-y-3">
            {company.interacoes.map((item) => (
              <li key={item.id} className="border-l-2 border-[#079ED4] pl-3 text-sm">
                <div className="font-medium">{INTERACAO_LABEL[item.tipo] ?? item.tipo}</div>
                <div>{item.descricao}</div>
                <div className="text-xs text-muted-foreground">
                  {formatDateTime(item.ocorreuEm)}
                  {item.autor ? ` · ${item.autor.name}` : ""}
                  {item.contact ? ` · ${item.contact.nome}` : ""}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">Atividades</h2>
            {company.atividades.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma atividade.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {company.atividades.map((item) => (
                  <li key={item.id}>
                    <strong>{item.titulo}</strong> · {item.status} · {item.data.slice(0, 10)}
                    {item.horario ? ` ${item.horario}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">Objeções</h2>
            <form className="mb-3 space-y-2" onSubmit={saveObjecao}>
              <select className={FILTER_NATIVE} value={objecao.typeId} onChange={(e) => setObjecao({ ...objecao, typeId: e.target.value })}>
                <option value="">Tipo de objeção</option>
                {catalogos?.objectionTypes.filter((item) => item.ativo).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
              <Textarea
                required
                placeholder="Descrição"
                value={objecao.descricao}
                onChange={(e) => setObjecao({ ...objecao, descricao: e.target.value })}
              />
              <Input
                placeholder="Observações"
                value={objecao.observacoes}
                onChange={(e) => setObjecao({ ...objecao, observacoes: e.target.value })}
              />
              <Button type="submit">Registrar objeção</Button>
            </form>
            <ul className="space-y-2 text-sm">
              {company.objecoes.map((item) => (
                <li key={item.id}>
                  <strong>{item.type?.nome ?? "Objeção"}</strong>: {item.descricao}
                  <div className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

function Labeled({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input name={name} defaultValue={defaultValue} />
    </div>
  );
}
