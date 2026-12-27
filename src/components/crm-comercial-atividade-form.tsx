import type { ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  MessageCircle,
  Phone,
  Presentation,
  Save,
  Type,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Catalogos, Responsavel } from "@/lib/crm-comercial-api";
import { cn } from "@/lib/utils";

const selectClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white pl-4 pr-10 text-sm text-[#16324A] shadow-none dark:border-white/15 dark:bg-[#1c2430] dark:text-[#f8fafc]";

export type AtividadeFormMode = "nova" | "editar" | "reagendar";

export type AtividadeFormState = {
  companyId: string;
  typeId: string;
  titulo: string;
  descricao: string;
  data: string;
  horario: string;
  responsavelId: string;
};

export function atividadeFormVazio(companyId = ""): AtividadeFormState {
  return {
    companyId,
    typeId: "",
    titulo: "",
    descricao: "",
    data: hojeIso(),
    horario: "10:00",
    responsavelId: "",
  };
}

export function AtividadeForm({
  mode,
  form,
  empresas,
  tipos,
  responsaveis,
  empresaFixa = false,
  onChange,
  onBack,
  onSave,
}: {
  mode: AtividadeFormMode;
  form: AtividadeFormState;
  empresas: Array<{ id: string; nome: string }>;
  tipos: Catalogos["activityTypes"];
  responsaveis: Responsavel[];
  empresaFixa?: boolean;
  onChange: (form: AtividadeFormState) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const titulo =
    mode === "reagendar" ? "Reagendar atividade" : mode === "editar" ? "Editar atividade" : "Criar atividade";
  const descricao =
    mode === "reagendar"
      ? "Atualize a data e o horário deste compromisso comercial."
      : mode === "editar"
        ? "Ajuste os dados da atividade e mantenha o follow-up em dia."
        : "Agende um novo compromisso comercial e mantenha a prospecção organizada.";

  return (
    <div className="w-full space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
            <p className="text-sm text-muted-foreground">{descricao}</p>
          </div>
        </div>
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </div>

      <div className="space-y-6 rounded-3xl border border-primary/10 bg-gradient-to-br from-card to-primary/[0.03] p-6 shadow-sm">
        <Section icon={CalendarDays} title="Tipo de atividade" hint="Escolha qual é o tipo de atividade.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tipos.map((tipo) => {
              const visual = tipoVisual(tipo.nome);
              const Icon = visual.icon;
              const selected = form.typeId === tipo.id;
              return (
                <button
                  key={tipo.id}
                  type="button"
                  onClick={() => onChange({ ...form, typeId: tipo.id })}
                  className={cn(
                    "flex min-h-14 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition",
                    selected
                      ? "border-primary bg-background shadow-sm"
                      : cn(visual.className, "border-transparent hover:brightness-[0.98]"),
                  )}
                >
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm", visual.well)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">{tipo.nome}</span>
                  {selected ? (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Section>

        <Section icon={Building2} title="Imobiliária" hint="Escolha a imobiliária deste compromisso.">
          <select
            className={selectClass}
            value={form.companyId}
            disabled={empresaFixa}
            onChange={(event) => onChange({ ...form, companyId: event.target.value })}
          >
            <option value="">Selecione</option>
            {empresas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </Section>

        <Section icon={Type} title="Título" hint="Descreva rapidamente a atividade.">
          <Input
            className={selectClass}
            placeholder="Ex: Retornar ligação, demonstração com a equipe..."
            value={form.titulo}
            onChange={(event) => onChange({ ...form, titulo: event.target.value })}
          />
        </Section>

        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          <Section icon={CalendarDays} title="Data">
            <Input
              className={selectClass}
              type="date"
              value={form.data}
              onChange={(event) => onChange({ ...form, data: event.target.value })}
            />
          </Section>
          <Section icon={Clock3} title="Horário">
            <Input
              className={selectClass}
              type="time"
              value={form.horario}
              onChange={(event) => onChange({ ...form, horario: event.target.value })}
            />
          </Section>
        </div>

        <Section icon={UserRound} title="Responsável">
          <select
            className={selectClass}
            value={form.responsavelId}
            onChange={(event) => onChange({ ...form, responsavelId: event.target.value })}
          >
            <option value="">Eu</option>
            {responsaveis.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Section>

        <Section icon={FileText} title="Descrição">
          <div className="relative">
            <Textarea
              className="min-h-28 rounded-xl"
              maxLength={500}
              placeholder="Adicione mais detalhes sobre a atividade..."
              value={form.descricao}
              onChange={(event) => onChange({ ...form, descricao: event.target.value.slice(0, 500) })}
            />
            <span className="absolute bottom-2 right-3 text-xs text-muted-foreground">{form.descricao.length}/500</span>
          </div>
        </Section>

        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <Button type="button" variant="outline" onClick={onBack}>
            <X className="h-4 w-4" />
            Cancelar
          </Button>
          <Button type="button" onClick={onSave}>
            <Save className="h-4 w-4" />
            Salvar
          </Button>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: typeof CalendarDays;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon className="h-4 w-4 text-muted-foreground" />
        {title}
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {children}
    </section>
  );
}

function tipoVisual(nome: string) {
  const key = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (key.includes("whats")) return { icon: MessageCircle, className: "bg-[#E7F8EF] text-[#079455]", well: "bg-[#12B76A] text-white" };
  if (key.includes("liga")) return { icon: Phone, className: "bg-[#E8F4FC] text-[#079ED4]", well: "bg-[#079ED4] text-white" };
  if (key.includes("demo")) return { icon: Presentation, className: "bg-[#E7F8EF] text-[#079455]", well: "bg-[#12B76A] text-white" };
  if (key.includes("follow")) return { icon: MessageCircle, className: "bg-[#F3EEFF] text-[#7C3AED]", well: "bg-[#7C3AED] text-white" };
  if (key.includes("propost")) return { icon: FileText, className: "bg-[#E8F4FC] text-[#2563EB]", well: "bg-[#2563EB] text-white" };
  if (key.includes("reun")) return { icon: CalendarDays, className: "bg-[#FFF4E5] text-[#C47B00]", well: "bg-[#F59E0B] text-white" };
  return { icon: CalendarClock, className: "bg-[#F4F7F8] text-[#5C6B76]", well: "bg-[#64748B] text-white" };
}

function hojeIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
