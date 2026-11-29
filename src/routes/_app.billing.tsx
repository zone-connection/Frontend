import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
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
import { ApiError, apiFetch } from "@/lib/api";
import { fetchTenants, type Tenant } from "@/lib/tenants-api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/billing")({
  head: () => ({ meta: [{ title: "Billing — Zone Connection" }] }),
  component: BillingPage,
});

type Plan = { id: string; name: string; defaultAmount: string; active: boolean };
type Payment = {
  id: string;
  competence: string;
  amount: string;
  dueDate: string;
  status: string;
  paymentMethod: string;
  paymentProvider: string;
};
type Subscription = {
  id: string;
  amount: string;
  billingAnchorDay: number;
  financialStatus: string;
  operationalStatus: string;
  payerEmail: string;
  nextDueDate: string | null;
  tenant?: { id: string; name: string };
  payments?: Payment[];
  initPoint?: string | null;
};

function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selected, setSelected] = useState<Subscription | null>(null);
  const [planName, setPlanName] = useState("");
  const [planAmount, setPlanAmount] = useState("");
  const [form, setForm] = useState({
    tenantId: "",
    planId: "",
    amount: "",
    billingAnchorDay: "10",
    firstDueDate: "",
    payerEmail: "",
    paymentMethod: "pix",
  });
  const [releaseUntil, setReleaseUntil] = useState("");
  const [releaseReason, setReleaseReason] = useState("");

  async function reload() {
    const [planRows, subscriptionRows, tenantRows] = await Promise.all([
      apiFetch<Plan[]>("/billing/plans"),
      apiFetch<Subscription[]>("/billing/subscriptions"),
      fetchTenants(),
    ]);
    setPlans(planRows);
    setSubscriptions(subscriptionRows);
    setTenants(tenantRows);
  }

  useEffect(() => {
    void reload().catch(() => toast.error("Não foi possível carregar o billing."));
  }, []);

  const summary = useMemo(() => {
    const active = subscriptions.filter((item) => item.operationalStatus === "ativa").length;
    const late = subscriptions.filter((item) => item.financialStatus === "em_atraso").length;
    const pending = subscriptions.filter((item) => item.financialStatus === "pendente").length;
    const revenue = subscriptions
      .filter((item) => item.operationalStatus === "ativa" || item.operationalStatus === "pendente")
      .reduce((total, item) => total + Number(item.amount), 0);
    return { active, late, pending, revenue };
  }, [subscriptions]);

  async function createPlan(event: FormEvent) {
    event.preventDefault();
    await apiFetch("/billing/plans", {
      method: "POST",
      body: { name: planName, defaultAmount: Number(planAmount) },
    });
    setPlanName("");
    setPlanAmount("");
    toast.success("Plano criado.");
    await reload();
  }

  async function createSubscription(event: FormEvent) {
    event.preventDefault();
    const created = await apiFetch<Subscription>("/billing/subscriptions", {
      method: "POST",
      body: {
        tenantId: form.tenantId,
        planId: form.planId || undefined,
        amount: Number(form.amount),
        billingAnchorDay: Number(form.billingAnchorDay),
        firstDueDate: form.firstDueDate,
        payerEmail: form.payerEmail,
        paymentMethod: form.paymentMethod,
      },
    });
    toast.success(created.initPoint ? "Assinatura criada. Link do cartão enviado." : "Assinatura criada.");
    if (created.initPoint) window.open(created.initPoint, "_blank", "noopener,noreferrer");
    await reload();
  }

  async function openDetail(id: string) {
    const row = await apiFetch<Subscription>(`/billing/subscriptions/${id}`);
    setSelected(row);
  }

  async function manualPay(paymentId: string) {
    if (!selected) return;
    await apiFetch(`/billing/subscriptions/${selected.id}/payments/${paymentId}/manual`, {
      method: "POST",
      body: {},
    });
    toast.success("Pagamento manual registrado.");
    await openDetail(selected.id);
    await reload();
  }

  async function cancel() {
    if (!selected) return;
    await apiFetch(`/billing/subscriptions/${selected.id}/cancel`, { method: "POST", body: {} });
    toast.success("Cancelamento registrado.");
    await openDetail(selected.id);
  }

  async function release(event: FormEvent) {
    event.preventDefault();
    if (!selected?.tenant?.id) return;
    await apiFetch(`/billing/tenants/${selected.tenant.id}/access-release`, {
      method: "POST",
      body: { reason: releaseReason, until: new Date(releaseUntil).toISOString() },
    });
    toast.success("Liberação manual registrada. A dívida não foi quitada.");
    setReleaseReason("");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Assinaturas da Zone Connection. O bloqueio do CRM só vale com BILLING_ENFORCE_ACCESS ligado." />
      <div className="grid gap-3 md:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Receita mensal em aberto</p><p className="text-2xl font-semibold">R$ {summary.revenue.toFixed(2)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Ativas</p><p className="text-2xl font-semibold">{summary.active}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Em atraso</p><p className="text-2xl font-semibold">{summary.late}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Pendentes</p><p className="text-2xl font-semibold">{summary.pending}</p></CardContent></Card>
      </div>

      <form onSubmit={(event) => void createPlan(event).catch(() => toast.error("Não foi possível criar o plano."))} className="grid gap-3 md:grid-cols-3">
        <div><Label>Novo plano</Label><Input value={planName} onChange={(event) => setPlanName(event.target.value)} required /></div>
        <div><Label>Valor padrão</Label><Input value={planAmount} onChange={(event) => setPlanAmount(event.target.value)} required /></div>
        <div className="flex items-end"><Button type="submit">Salvar plano</Button></div>
      </form>

      <form onSubmit={(event) => void createSubscription(event).catch((error: unknown) => toast.error(error instanceof ApiError ? error.message : "Não foi possível criar a assinatura."))} className="grid gap-3 md:grid-cols-3">
        <div>
          <Label>Imobiliária</Label>
          <Select value={form.tenantId} onValueChange={(tenantId) => setForm({ ...form, tenantId })}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{tenants.map((tenant) => <SelectItem key={tenant.id} value={tenant.id}>{tenant.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Plano</Label>
          <Select value={form.planId} onValueChange={(planId) => {
            const plan = plans.find((item) => item.id === planId);
            setForm({ ...form, planId, amount: plan?.defaultAmount ?? form.amount });
          }}>
            <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
            <SelectContent>{plans.map((plan) => <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Valor negociado</Label><Input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></div>
        <div><Label>Dia de vencimento (1 a 28)</Label><Input value={form.billingAnchorDay} onChange={(event) => setForm({ ...form, billingAnchorDay: event.target.value })} required /></div>
        <div><Label>Primeiro vencimento</Label><Input type="date" value={form.firstDueDate} onChange={(event) => setForm({ ...form, firstDueDate: event.target.value })} required /></div>
        <div><Label>E-mail do pagador</Label><Input type="email" value={form.payerEmail} onChange={(event) => setForm({ ...form, payerEmail: event.target.value })} required /></div>
        <div>
          <Label>Pagamento</Label>
          <Select value={form.paymentMethod} onValueChange={(paymentMethod) => setForm({ ...form, paymentMethod })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pix">PIX manual</SelectItem>
              <SelectItem value="boleto">Boleto manual</SelectItem>
              <SelectItem value="cartao">Cartão Mercado Pago</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end"><Button type="submit">Criar assinatura</Button></div>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          {subscriptions.map((item) => (
            <button key={item.id} type="button" className="w-full rounded-md border p-3 text-left" onClick={() => void openDetail(item.id)}>
              <p className="font-medium">{item.tenant?.name ?? item.payerEmail}</p>
              <p className="text-sm text-muted-foreground">R$ {item.amount} · dia {item.billingAnchorDay} · {item.financialStatus} · {item.operationalStatus}</p>
            </button>
          ))}
        </div>
        {selected ? (
          <Card>
            <CardContent className="space-y-3 p-4">
              <p className="font-medium">{selected.tenant?.name}</p>
              <p className="text-sm text-muted-foreground">{selected.payerEmail}</p>
              {(selected.payments ?? []).map((payment) => (
                <div key={payment.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>{payment.competence} · {payment.status} · {payment.paymentMethod}</span>
                  {payment.paymentProvider === "manual" && payment.status !== "aprovado" ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => void manualPay(payment.id).catch(() => toast.error("Baixa não registrada."))}>Dar baixa</Button>
                  ) : null}
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => void apiFetch<{ initPoint: string | null }>(`/billing/subscriptions/${selected.id}/card-link`, { method: "POST", body: {} }).then((result) => { if (result.initPoint) window.open(result.initPoint, "_blank", "noopener,noreferrer"); else toast.error("O Mercado Pago não devolveu o link."); }).catch((error: unknown) => toast.error(error instanceof ApiError ? error.message : "Não foi possível gerar o link."))}>Gerar link do cartão</Button>
              <Button type="button" variant="outline" onClick={() => void cancel().catch(() => toast.error("Cancelamento não registrado."))}>Cancelar no fim do período</Button>
              <form onSubmit={(event) => void release(event).catch(() => toast.error("Liberação não registrada."))} className="space-y-2">
                <Label>Liberar acesso até</Label>
                <Input type="datetime-local" value={releaseUntil} onChange={(event) => setReleaseUntil(event.target.value)} required />
                <Input value={releaseReason} onChange={(event) => setReleaseReason(event.target.value)} placeholder="Motivo" required />
                <Button type="submit">Liberar sem quitar</Button>
              </form>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
