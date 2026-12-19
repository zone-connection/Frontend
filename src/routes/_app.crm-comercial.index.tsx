import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/app-shell";
import { FinanceKpiCard } from "@/components/finance-kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api";
import { fetchDashboard, type Dashboard } from "@/lib/crm-comercial-api";
import type { ReactNode } from "react";
import {
  Building2,
  CalendarClock,
  Handshake,
  Phone,
  Target,
  TriangleAlert,
} from "lucide-react";

export const Route = createFileRoute("/_app/crm-comercial/")({
  component: Page,
});

function monthStart() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function Page() {
  const [de, setDe] = useState(monthStart);
  const [ate, setAte] = useState(today);
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDashboard(de, ate)
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : "Não foi possível carregar o painel.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [de, ate]);

  const k = data?.indicadores;

  return (
    <div className="space-y-5">
      <PageHeader
        title="CRM Comercial"
        description="Prospecção das imobiliárias pela Zone Connection."
      />
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor="crm-de">De</Label>
          <Input id="crm-de" type="date" value={de} onChange={(e) => setDe(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="crm-ate">Até</Label>
          <Input id="crm-ate" type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {loading && !data ? <p className="text-sm text-muted-foreground">Carregando indicadores…</p> : null}
      {k ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <FinanceKpiCard label="Imobiliárias cadastradas" value={k.totalImobiliarias} icon={Building2} tone="blue" format="number" />
            <FinanceKpiCard label="Oportunidades em andamento" value={k.oportunidadesEmAndamento} icon={Target} tone="teal" format="number" />
            <FinanceKpiCard label="Demonstrações no mês" value={k.demonstracoesMes} icon={Handshake} tone="violet" format="number" />
            <FinanceKpiCard label="Convertidos no mês" value={k.convertidosMes} icon={Handshake} tone="emerald" format="number" />
            <FinanceKpiCard label="Atividades pendentes" value={k.atividadesPendentes} icon={CalendarClock} tone="orange" format="number" />
            <FinanceKpiCard label="Follow-ups atrasados" value={k.followUpsAtrasados} icon={TriangleAlert} tone="red" format="number" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceKpiCard label="Taxa de conversão" value={k.taxaConversao} icon={Target} tone="blue-3" format="percent" />
            <FinanceKpiCard label="Contatos no período" value={k.contatosRealizados} icon={Phone} tone="blue-2" format="number" />
            <FinanceKpiCard label="Sem retorno" value={k.semRetorno} icon={TriangleAlert} tone="rose" format="number" />
            <FinanceKpiCard
              label="Receita mensal das conversões"
              value={k.receitaMensal}
              icon={Handshake}
              tone="emerald"
            />
          </div>
          {!k.receitaDisponivel ? (
            <p className="text-xs text-muted-foreground">
              A receita fica em zero enquanto a conversão não estiver ligada a uma assinatura da plataforma.
            </p>
          ) : null}
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Novas imobiliárias cadastradas">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.conquistasPorMes}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="#079ED4" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Conversões por período">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.conversoesPorMes}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#079ED4" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Oportunidades por etapa">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.porEtapa}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nome" hide />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#0B3148" radius={4} />
                </BarChart>
              </ResponsiveContainer>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {data.porEtapa.map((item) => (
                  <li key={item.id}>
                    {item.nome}: {item.total}
                  </li>
                ))}
              </ul>
            </ChartCard>
            <ChartCard title="Origens da prospecção">
              {data.porOrigem.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma imobiliária cadastrada.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data.porOrigem.map((item) => (
                    <li key={item.id ?? "sem"} className="flex justify-between gap-3">
                      <span>{item.nome}</span>
                      <strong>{item.total}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Motivos de perda">
              {data.motivosPerda.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma perda registrada.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data.motivosPerda.map((item) => (
                    <li key={item.id ?? item.nome} className="flex justify-between gap-3">
                      <span>{item.nome}</span>
                      <strong>{item.total}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>
            <ChartCard title="Objeções mais frequentes">
              {data.objecoes.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma objeção registrada.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data.objecoes.map((item) => (
                    <li key={item.id ?? item.nome} className="flex justify-between gap-3">
                      <span>{item.nome}</span>
                      <strong>{item.total}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>
          </div>
        </>
      ) : null}
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
