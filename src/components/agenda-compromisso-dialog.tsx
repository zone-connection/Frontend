import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Pencil } from "lucide-react";
import { toast } from "sonner";
import { AgendamentoTipoPicker } from "@/components/agenda-tipo-option";
import { TimePicker } from "@/components/time-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import {
  AGENDAMENTO_ALVO_LABEL,
  AGENDAMENTO_ESCOPO_LABEL,
  AGENDAMENTO_RECURRENCE_LABEL,
  AGENDAMENTO_STATUS_LABEL,
  AGENDAMENTO_TIPO_LABEL,
  AGENDAMENTO_TIPOS,
  getAgendamentoVinculoLabel,
  imovelAgendaResumo,
  isAgendamentoAniversario,
  googlePessoalEventId,
  isAgendamentoGooglePessoal,
  tituloComPrefixoTipo,
  tituloSemPrefixoTipo,
  updateAgendamento,
  type Agendamento,
  type AgendamentoTipo,
} from "@/lib/agenda-api";
import {
  deleteGooglePessoalEvent,
  updateGooglePessoalEvent,
} from "@/lib/google-calendar-api";
import { getSession } from "@/lib/auth";
import { isCorretorLike } from "@/lib/permissions";

type Props = {
  item: Agendamento | null;
  somenteLeitura?: boolean;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
};

type EditForm = {
  tipo: AgendamentoTipo;
  titulo: string;
  data: string;
  horaInicio: string;
  horaFim: string;
  local: string;
  observacoes: string;
  toleranciaAtiva: boolean;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function dataLocal(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function horaLocal(iso: string) {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isoLocal(data: string, horario: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  const [hora, minuto] = horario.split(":").map(Number);
  return new Date(ano, mes - 1, dia, hora || 0, minuto || 0, 0, 0).toISOString();
}

function formatarQuando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

function formatarHora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formDoItem(item: Agendamento): EditForm {
  const fim = item.endsAt
    ? horaLocal(item.endsAt)
    : horaLocal(new Date(new Date(item.startsAt).getTime() + 60 * 60 * 1000).toISOString());
  return {
    tipo: item.tipo,
    titulo: isAgendamentoGooglePessoal(item)
      ? item.titulo
      : tituloComPrefixoTipo(item.tipo, item.titulo),
    data: dataLocal(item.startsAt),
    horaInicio: horaLocal(item.startsAt),
    horaFim: fim,
    local: item.local ?? "",
    observacoes: item.observacoes ?? "",
    toleranciaAtiva: item.toleranciaAtiva,
  };
}

function eventoVirtual(item: Agendamento) {
  return (
    isAgendamentoAniversario(item) ||
    item.id.startsWith("usado-visita:") ||
    item.id.startsWith("captacao-prazo:") ||
    item.id.startsWith("mural-retirada:") ||
    item.id.startsWith("mural-devolucao:")
  );
}

export function podeEditarCompromisso(
  item: Agendamento,
  somenteLeitura = false,
) {
  if (somenteLeitura) return false;
  if (isAgendamentoGooglePessoal(item)) return true;
  if (eventoVirtual(item)) return false;
  const session = getSession();
  if (!session) return false;
  if (
    item.autor.role === "admin" &&
    session.role !== "admin" &&
    session.role !== "super_admin"
  ) {
    return false;
  }
  if (item.tipo === "bloqueio" && isCorretorLike(session.role)) return false;
  if (
    item.atribuidoParaId &&
    item.atribuidoParaId === session.id &&
    item.autor.id !== session.id
  ) {
    return false;
  }
  return true;
}

function Linha({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  if (value == null || value === "") return null;
  return (
    <div className="grid gap-0.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="text-sm text-[#0B3148] dark:text-[#f8fafc]">{value}</div>
    </div>
  );
}

export function AgendaCompromissoDialog({
  item,
  somenteLeitura = false,
  onClose,
  onChanged,
}: Props) {
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState<EditForm | null>(null);

  useEffect(() => {
    setEditando(false);
    setForm(item ? formDoItem(item) : null);
  }, [item]);

  const podeEditar = item ? podeEditarCompromisso(item, somenteLeitura) : false;
  const vinculo = item ? getAgendamentoVinculoLabel(item) : null;
  const imovel = item ? imovelAgendaResumo(item.imovel) : null;

  async function mudarStatus(status: "concluido" | "cancelado") {
    if (!item) return;
    setSalvando(true);
    try {
      await updateAgendamento(item.id, { status });
      await onChanged();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Não foi possível atualizar.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirGoogle() {
    if (!item) return;
    const eventId = googlePessoalEventId(item.id);
    if (!eventId) return;
    setSalvando(true);
    try {
      await deleteGooglePessoalEvent(eventId);
      toast.success("Evento excluído do Google Agenda.");
      await onChanged();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir o evento.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function salvar() {
    if (!item || !form) return;
    const googlePessoal = isAgendamentoGooglePessoal(item);
    const titulo = googlePessoal
      ? form.titulo.trim()
      : tituloComPrefixoTipo(form.tipo, form.titulo);
    if (
      googlePessoal
        ? titulo.length < 1
        : tituloSemPrefixoTipo(titulo).length < 2
    ) {
      toast.error("Informe um título.");
      return;
    }
    if (!form.data || !form.horaInicio) {
      toast.error("Informe a data e o horário.");
      return;
    }
    setSalvando(true);
    try {
      if (googlePessoal) {
        const eventId = googlePessoalEventId(item.id);
        if (!eventId) throw new Error("Evento do Google Agenda inválido.");
        await updateGooglePessoalEvent(eventId, {
          titulo,
          startsAt: isoLocal(form.data, form.horaInicio),
          endsAt: form.horaFim ? isoLocal(form.data, form.horaFim) : null,
          local: form.local.trim() || null,
          observacoes: form.observacoes.trim() || null,
        });
      } else {
        await updateAgendamento(item.id, {
          tipo: form.tipo,
          titulo,
          startsAt: isoLocal(form.data, form.horaInicio),
          endsAt: form.horaFim ? isoLocal(form.data, form.horaFim) : null,
          local: form.local.trim() || null,
          observacoes: form.observacoes.trim() || null,
          toleranciaAtiva: form.tipo === "visita" ? form.toleranciaAtiva : false,
        });
      }
      toast.success(
        googlePessoal ? "Evento atualizado no Google Agenda." : "Compromisso atualizado.",
      );
      await onChanged();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar o compromisso.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open={item != null}
      onOpenChange={(aberto) => {
        if (!aberto) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-lg gap-0 overflow-hidden p-0 sm:rounded-xl">
        {item && form ? (
          <>
            <div className="border-b border-[#E6EDF2] px-5 pb-4 pt-5 pr-12">
              <DialogHeader className="space-y-1 text-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#05749E]">
                  {editando
                    ? isAgendamentoGooglePessoal(item)
                      ? "Editar evento"
                      : "Editar compromisso"
                    : isAgendamentoGooglePessoal(item)
                      ? "Google Agenda"
                      : "Compromisso"}
                </p>
                <DialogTitle className="text-lg font-semibold tracking-tight text-[#0B3148] dark:text-[#f8fafc]">
                  {item.titulo}
                </DialogTitle>
              </DialogHeader>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="secondary">
                  {isAgendamentoGooglePessoal(item)
                    ? "Google Agenda"
                    : AGENDAMENTO_TIPO_LABEL[item.tipo]}
                </Badge>
                <Badge variant="outline">
                  {AGENDAMENTO_STATUS_LABEL[item.status]}
                </Badge>
              </div>
            </div>

            <div className="max-h-[min(60vh,520px)] space-y-4 overflow-y-auto px-5 py-4">
              {editando ? (
                <div className="space-y-4">
                  {isAgendamentoGooglePessoal(item) ? null : (
                    <div className="space-y-2">
                      <Label>Tipo</Label>
                      <AgendamentoTipoPicker
                        appearance="soft"
                        value={form.tipo}
                        options={AGENDAMENTO_TIPOS.filter(
                          (tipo) =>
                            tipo !== "retirada_chave" || item.tipo === "retirada_chave",
                        )}
                        onChange={(tipo) =>
                          setForm({
                            ...form,
                            tipo,
                            titulo: tituloComPrefixoTipo(tipo, form.titulo),
                          })
                        }
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="compromisso-titulo">Título</Label>
                    <Input
                      id="compromisso-titulo"
                      value={form.titulo}
                      onChange={(event) =>
                        setForm({ ...form, titulo: event.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-2 sm:col-span-1">
                      <Label htmlFor="compromisso-data">Data</Label>
                      <Input
                        id="compromisso-data"
                        type="date"
                        value={form.data}
                        onChange={(event) =>
                          setForm({ ...form, data: event.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Início</Label>
                      <TimePicker
                        value={form.horaInicio}
                        onChange={(horaInicio) =>
                          setForm({ ...form, horaInicio })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Término</Label>
                      <TimePicker
                        value={form.horaFim}
                        onChange={(horaFim) => setForm({ ...form, horaFim })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="compromisso-local">Local</Label>
                    <Input
                      id="compromisso-local"
                      value={form.local}
                      placeholder="Local"
                      onChange={(event) =>
                        setForm({ ...form, local: event.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="compromisso-obs">Observações</Label>
                    <Textarea
                      id="compromisso-obs"
                      value={form.observacoes}
                      placeholder="Detalhes do compromisso"
                      onChange={(event) =>
                        setForm({ ...form, observacoes: event.target.value })
                      }
                    />
                  </div>
                  {form.tipo === "visita" ? (
                    <label className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm">
                      <span>Tolerância de 2 horas</span>
                      <Switch
                        checked={form.toleranciaAtiva}
                        onCheckedChange={(toleranciaAtiva) =>
                          setForm({ ...form, toleranciaAtiva })
                        }
                      />
                    </label>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3">
                  {isAgendamentoGooglePessoal(item) ? (
                    <p className="text-sm text-muted-foreground">
                      Evento da sua Google Agenda. Só você vê este item no
                      sistema. Você pode editar ou excluir daqui.
                    </p>
                  ) : null}
                  <Linha
                    label="Quando"
                    value={
                      item.endsAt
                        ? `${formatarQuando(item.startsAt)} até ${formatarHora(item.endsAt)}`
                        : formatarQuando(item.startsAt)
                    }
                  />
                  <Linha label="Local" value={item.local} />
                  <Linha label="Observações" value={item.observacoes} />
                  <Linha
                    label="Contato"
                    value={
                      item.lead
                        ? `${item.lead.nome}${item.lead.telefone ? ` · ${item.lead.telefone}` : ""}`
                        : null
                    }
                  />
                  <Linha label="Responsável" value={item.atribuidoPara?.name} />
                  <Linha label="Criado por" value={item.autor.name} />
                  <Linha
                    label="Visibilidade"
                    value={
                      item.alvoTipo !== "nenhum"
                        ? AGENDAMENTO_ALVO_LABEL[item.alvoTipo]
                        : AGENDAMENTO_ESCOPO_LABEL[item.escopo]
                    }
                  />
                  <Linha label="Equipe" value={item.alvoEquipe?.name} />
                  <Linha label="Gerente" value={item.alvoGerente?.name} />
                  <Linha
                    label="Empreendimento"
                    value={item.empreendimento?.nome}
                  />
                  <Linha label="Imóvel" value={imovel} />
                  <Linha label="Vínculo" value={vinculo} />
                  <Linha
                    label="Chave"
                    value={
                      item.muralChave
                        ? `${item.muralChave.identificador}${item.chaveRetiradaEm ? " · retirada" : ""}`
                        : null
                    }
                  />
                  <Linha
                    label="Tolerância"
                    value={
                      item.tipo === "visita"
                        ? item.toleranciaAtiva
                          ? "2 horas"
                          : "Sem tolerância"
                        : null
                    }
                  />
                  <Linha
                    label="Repetição"
                    value={
                      item.recurrenceFreq !== "unica"
                        ? `${AGENDAMENTO_RECURRENCE_LABEL[item.recurrenceFreq]}${
                            item.recurrenceUntil
                              ? ` até ${new Date(item.recurrenceUntil).toLocaleDateString("pt-BR")}`
                              : ""
                          }`
                        : null
                    }
                  />
                  <Linha
                    label="Solicitação"
                    value={
                      item.solicitacaoStatus !== "nenhuma"
                        ? item.solicitacaoStatus === "pendente"
                          ? "Aguardando o gerente"
                          : item.solicitacaoStatus === "aprovada"
                            ? "Aprovada"
                            : "Recusada"
                        : null
                    }
                  />
                  <Linha label="Motivo da recusa" value={item.motivoRecusa} />
                  <Linha
                    label="Aprovado por"
                    value={item.aprovadoPor?.name}
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E6EDF2] px-5 py-3">
              {editando ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={salvando}
                    onClick={() => {
                      setEditando(false);
                      setForm(formDoItem(item));
                    }}
                  >
                    Voltar
                  </Button>
                  <Button
                    type="button"
                    disabled={salvando}
                    onClick={() => void salvar()}
                  >
                    Salvar
                  </Button>
                </>
              ) : (
                <>
                  {isAgendamentoGooglePessoal(item) && podeEditar ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={salvando}
                      onClick={() => void excluirGoogle()}
                    >
                      Excluir
                    </Button>
                  ) : item.status === "agendado" && podeEditar ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={salvando}
                        onClick={() => void mudarStatus("cancelado")}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={salvando}
                        onClick={() => void mudarStatus("concluido")}
                      >
                        Concluir
                      </Button>
                    </>
                  ) : null}
                  {podeEditar ? (
                    <Button
                      type="button"
                      disabled={salvando}
                      onClick={() => setEditando(true)}
                    >
                      <Pencil className="mr-1.5 h-4 w-4" />
                      Editar
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={onClose}>
                      Fechar
                    </Button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            Carregando compromisso…
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
