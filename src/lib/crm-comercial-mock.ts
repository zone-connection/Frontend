import type {
  Activity,
  AtividadesResumo,
  CatalogItem,
  Catalogos,
  CompanyDetail,
  CompanyListItem,
  Contact,
  Dashboard,
  EmpresasResumo,
  Funil,
  GoalView,
  PageResult,
  Potencial,
  Responsavel,
  Stage,
} from "@/lib/crm-comercial-api";

export function crmComercialMockAtivo() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

const stages: Stage[] = [
  { id: "st-nao", slug: "nao-contatado", nome: "Não contatado", ordem: 1, cor: "#64748B", kind: "aberto", ativo: true },
  { id: "st-primeiro", slug: "primeiro-contato", nome: "Primeiro contato", ordem: 2, cor: "#079ED4", kind: "aberto", ativo: true },
  { id: "st-negociacao", slug: "em-negociacao", nome: "Em negociação", ordem: 3, cor: "#0EA5E9", kind: "aberto", ativo: true },
  { id: "st-demo-ag", slug: "demonstracao-agendada", nome: "Demonstração agendada", ordem: 4, cor: "#8B5CF6", kind: "aberto", ativo: true },
  { id: "st-demo-ok", slug: "demonstracao-realizada", nome: "Demonstração realizada", ordem: 5, cor: "#6366F1", kind: "aberto", ativo: true },
  { id: "st-proposta", slug: "proposta-enviada", nome: "Proposta enviada", ordem: 6, cor: "#F59E0B", kind: "aberto", ativo: true },
  { id: "st-convertido", slug: "cliente-convertido", nome: "Cliente convertido", ordem: 7, cor: "#10B981", kind: "convertido", ativo: true },
  { id: "st-perdido", slug: "perdido", nome: "Perdido", ordem: 8, cor: "#EF4444", kind: "perdido", ativo: true },
];

const sources: CatalogItem[] = [
  "Instagram",
  "Google",
  "Indicação",
  "Prospecção ativa",
  "Eventos",
  "Parceiros",
  "Site da Zone Connection",
  "Outros",
].map((nome, index) => ({ id: `src-${index + 1}`, nome, ativo: true }));

const lossReasons: CatalogItem[] = [
  "Já utiliza outro CRM",
  "Não possui orçamento",
  "Não demonstrou interesse",
  "Não respondeu aos contatos",
  "Adiou a decisão",
  "Escolheu um concorrente",
  "Outro motivo",
].map((nome, index) => ({ id: `loss-${index + 1}`, nome, ativo: true }));

const activityTypes: CatalogItem[] = [
  "Ligação",
  "WhatsApp",
  "Reunião",
  "Demonstração",
  "Envio de proposta",
  "Follow-up",
  "Outros",
].map((nome, index) => ({ id: `act-${index + 1}`, nome, ativo: true }));

const objectionTypes: CatalogItem[] = [
  "Já utilizamos outro CRM",
  "O sistema está caro",
  "Precisamos conversar com os sócios",
  "Nossa equipe não gosta de mudar de sistema",
  "Não temos interesse no momento",
].map((nome, index) => ({ id: `obj-${index + 1}`, nome, ativo: true }));

const responsaveis: Responsavel[] = [
  { id: "resp-1", name: "Marina Alves", email: "marina@zoneconnection.local" },
  { id: "resp-2", name: "Rafael Costa", email: "rafael@zoneconnection.local" },
];

function day(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function stamp(offset: number, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function stageById(id: string) {
  return stages.find((item) => item.id === id) ?? stages[0];
}

function sourceById(id: string) {
  return sources.find((item) => item.id === id) ?? null;
}

function contact(
  companyId: string,
  id: string,
  nome: string,
  cargo: string,
  decisor: boolean,
): Contact {
  return {
    id,
    companyId,
    nome,
    cargo,
    telefone: "(41) 3333-1000",
    whatsapp: "(41) 99999-1000",
    email: `${nome.split(" ")[0].toLowerCase()}@imobiliaria.local`,
    observacoes: "",
    principal: true,
    decisor,
  };
}

type Seed = {
  id: string;
  nome: string;
  cidade: string;
  estado: string;
  sistema: string;
  potencial: Potencial;
  interesse: Potencial;
  sourceId: string;
  stageId: string;
  responsavelId: string;
  corretores: number;
  contato?: { nome: string; cargo: string; decisor: boolean };
  ultimoContato: number | null;
  proxima?: { titulo: string; offset: number; typeId: string; status?: Activity["status"] };
  semProximaAcao?: string;
  perda?: string;
};

const seeds: Seed[] = [
  { id: "emp-01", nome: "Horizonte Imóveis", cidade: "Curitiba", estado: "PR", sistema: "Vista", potencial: "alto", interesse: "alto", sourceId: "src-4", stageId: "st-nao", responsavelId: "resp-1", corretores: 18, ultimoContato: null },
  { id: "emp-02", nome: "Casa Norte", cidade: "Joinville", estado: "SC", sistema: "Jetimob", potencial: "medio", interesse: "medio", sourceId: "src-1", stageId: "st-nao", responsavelId: "resp-2", corretores: 9, contato: { nome: "Paulo Mendes", cargo: "Sócio", decisor: false }, ultimoContato: null },
  { id: "emp-03", nome: "Atlas Negócios", cidade: "Florianópolis", estado: "SC", sistema: "Kenlo", potencial: "alto", interesse: "alto", sourceId: "src-3", stageId: "st-primeiro", responsavelId: "resp-1", corretores: 22, contato: { nome: "Helena Dias", cargo: "Diretora", decisor: true }, ultimoContato: -1, proxima: { titulo: "Retornar ligação com a diretoria", offset: 0, typeId: "act-1" } },
  { id: "emp-04", nome: "Litoral Prime", cidade: "Balneário Camboriú", estado: "SC", sistema: "Superlógica", potencial: "alto", interesse: "medio", sourceId: "src-2", stageId: "st-negociacao", responsavelId: "resp-2", corretores: 31, contato: { nome: "Bruno Lima", cargo: "Gerente comercial", decisor: true }, ultimoContato: -2, proxima: { titulo: "Enviar comparativo de módulos", offset: 1, typeId: "act-6" } },
  { id: "emp-05", nome: "Serra Imóveis", cidade: "Gramado", estado: "RS", sistema: "Imoview", potencial: "medio", interesse: "alto", sourceId: "src-5", stageId: "st-demo-ag", responsavelId: "resp-1", corretores: 12, contato: { nome: "Carla Nunes", cargo: "Proprietária", decisor: true }, ultimoContato: -3, proxima: { titulo: "Demonstração com a equipe", offset: 0, typeId: "act-4" } },
  { id: "emp-06", nome: "Porto Brokers", cidade: "Porto Alegre", estado: "RS", sistema: "Vista", potencial: "medio", interesse: "medio", sourceId: "src-6", stageId: "st-demo-ok", responsavelId: "resp-2", corretores: 16, contato: { nome: "Diego Rocha", cargo: "Sócio", decisor: true }, ultimoContato: -4, proxima: { titulo: "Follow-up depois da demonstração", offset: 2, typeId: "act-6" } },
  { id: "emp-07", nome: "Vale Imóveis", cidade: "Blumenau", estado: "SC", sistema: "Kenlo", potencial: "alto", interesse: "alto", sourceId: "src-7", stageId: "st-proposta", responsavelId: "resp-1", corretores: 27, contato: { nome: "Fernanda Alves", cargo: "Diretora", decisor: true }, ultimoContato: -1, proxima: { titulo: "Cobrar retorno da proposta", offset: -1, typeId: "act-5" } },
  { id: "emp-08", nome: "Capital House", cidade: "São Paulo", estado: "SP", sistema: "Jetimob", potencial: "alto", interesse: "alto", sourceId: "src-3", stageId: "st-convertido", responsavelId: "resp-2", corretores: 40, contato: { nome: "André Martins", cargo: "CEO", decisor: true }, ultimoContato: -6, proxima: { titulo: "Onboarding comercial", offset: -5, typeId: "act-3", status: "concluida" } },
  { id: "emp-09", nome: "Oeste Imóveis", cidade: "Cascavel", estado: "PR", sistema: "Planilha", potencial: "baixo", interesse: "baixo", sourceId: "src-8", stageId: "st-perdido", responsavelId: "resp-1", corretores: 6, contato: { nome: "Sérgio Pinto", cargo: "Sócio", decisor: true }, ultimoContato: -12, perda: "loss-1" },
  { id: "emp-10", nome: "Maré Alta", cidade: "Santos", estado: "SP", sistema: "Superlógica", potencial: "medio", interesse: "medio", sourceId: "src-1", stageId: "st-negociacao", responsavelId: "resp-2", corretores: 14, contato: { nome: "Larissa Prado", cargo: "Gerente", decisor: true }, ultimoContato: -10, semProximaAcao: "Aguardando retorno dos sócios" },
  { id: "emp-11", nome: "Centro Sul", cidade: "Londrina", estado: "PR", sistema: "Vista", potencial: "baixo", interesse: "medio", sourceId: "src-4", stageId: "st-primeiro", responsavelId: "resp-1", corretores: 8, contato: { nome: "Tiago Freitas", cargo: "Corretor líder", decisor: false }, ultimoContato: -2 },
  { id: "emp-12", nome: "Baía Imóveis", cidade: "Vitória", estado: "ES", sistema: "Kenlo", potencial: "medio", interesse: "alto", sourceId: "src-2", stageId: "st-demo-ag", responsavelId: "resp-2", corretores: 11, contato: { nome: "Juliana Reis", cargo: "Diretora", decisor: true }, ultimoContato: -8, proxima: { titulo: "Confirmar demonstração", offset: -2, typeId: "act-4" } },
];

function buildCompany(seed: Seed): CompanyDetail {
  const stage = stageById(seed.stageId);
  const responsavel = responsaveis.find((item) => item.id === seed.responsavelId) ?? responsaveis[0];
  const contatos = seed.contato
    ? [contact(seed.id, `${seed.id}-ct`, seed.contato.nome, seed.contato.cargo, seed.contato.decisor)]
    : [];
  const atividades: Activity[] = seed.proxima
    ? [
        {
          id: `${seed.id}-at`,
          companyId: seed.id,
          contactId: contatos[0]?.id ?? null,
          typeId: seed.proxima.typeId,
          titulo: seed.proxima.titulo,
          descricao: seed.proxima.titulo.includes("ligação")
            ? "Confirmar interesse na proposta"
            : seed.proxima.titulo.includes("comparativo")
              ? "Enviar proposta com condições"
              : seed.proxima.titulo.includes("Demonstração")
                ? "Apresentar o sistema para o time"
                : seed.proxima.titulo.includes("Follow-up")
                  ? "Verificar retorno da equipe"
                  : seed.proxima.titulo.includes("proposta")
                    ? "Proposta personalizada"
                    : "Próximo contato comercial",
          data: day(seed.proxima.offset),
          horario: "10:00",
          status: seed.proxima.status ?? "pendente",
          type: activityTypes.find((item) => item.id === seed.proxima?.typeId),
          company: { id: seed.id, nome: seed.nome, cidade: seed.cidade, estado: seed.estado },
          contact: contatos[0] ? { id: contatos[0].id, nome: contatos[0].nome } : null,
          responsavel: { id: responsavel.id, name: responsavel.name },
        },
      ]
    : [];
  const proxima = atividades.find((item) => item.status === "pendente") ?? null;
  return {
    id: seed.id,
    nome: seed.nome,
    cnpj: null,
    cidade: seed.cidade,
    estado: seed.estado,
    sistemaAtual: seed.sistema,
    potencial: seed.potencial,
    interesse: seed.interesse,
    qtdCorretores: seed.corretores,
    source: sourceById(seed.sourceId),
    contatos,
    temDecisor: contatos.some((item) => item.decisor),
    proximaAtividade: proxima,
    oportunidade: {
      id: `${seed.id}-op`,
      ultimoContatoEm: seed.ultimoContato == null ? null : stamp(seed.ultimoContato),
      semProximaAcao: seed.semProximaAcao ?? "",
      stage,
      responsavel: { id: responsavel.id, name: responsavel.name },
    },
    createdAt: stamp(-14),
    site: `https://${seed.nome.toLowerCase().replace(/\s+/g, "")}.local`,
    instagram: `@${seed.nome.toLowerCase().replace(/\s+/g, "")}`,
    observacoes: "Cadastro de exemplo para visualizar o CRM Comercial no localhost.",
    interacoes: [
      {
        id: `${seed.id}-in-1`,
        tipo: "cadastro",
        descricao: "Imobiliária incluída na prospecção.",
        ocorreuEm: stamp(-14),
        autor: { id: responsavel.id, name: responsavel.name },
        contact: null,
      },
      ...(seed.ultimoContato == null
        ? []
        : [
            {
              id: `${seed.id}-in-2`,
              tipo: "whatsapp",
              descricao: "Conversa inicial sobre a operação da imobiliária.",
              ocorreuEm: stamp(seed.ultimoContato, 15),
              autor: { id: responsavel.id, name: responsavel.name },
              contact: contatos[0] ? { id: contatos[0].id, nome: contatos[0].nome } : null,
            },
          ]),
    ],
    atividades,
    objecoes:
      seed.stageId === "st-perdido" || seed.stageId === "st-negociacao"
        ? [
            {
              id: `${seed.id}-ob`,
              descricao: "A equipe já está acostumada com o sistema atual.",
              observacoes: "",
              createdAt: stamp(-5),
              type: objectionTypes[3],
              contact: contatos[0] ? { id: contatos[0].id, nome: contatos[0].nome } : null,
              autor: { id: responsavel.id, name: responsavel.name },
            },
          ]
        : [],
  };
}

let companies = seeds.map(buildCompany);
let goal: GoalView["meta"] = {
  prospectadas: 20,
  primeirosContatos: 15,
  demonstracoes: 8,
  propostas: 5,
  convertidos: 2,
};

function decorateActivity(item: Activity): Activity {
  const today = day(0);
  const date = item.data.slice(0, 10);
  const horario = /^\d{2}:\d{2}$/.test(item.horario) ? item.horario : "23:59";
  const moment = new Date(`${date}T${horario}:00`);
  return {
    ...item,
    hoje: item.status === "pendente" && date === today,
    atrasada: item.status === "pendente" && moment.getTime() < Date.now(),
  };
}

function listItem(company: CompanyDetail): CompanyListItem {
  return {
    id: company.id,
    nome: company.nome,
    cnpj: company.cnpj,
    cidade: company.cidade,
    estado: company.estado,
    sistemaAtual: company.sistemaAtual,
    potencial: company.potencial,
    interesse: company.interesse,
    qtdCorretores: company.qtdCorretores,
    source: company.source,
    contatos: company.contatos,
    temDecisor: company.temDecisor,
    proximaAtividade: company.proximaAtividade ? decorateActivity(company.proximaAtividade) : null,
    oportunidade: company.oportunidade,
  };
}

function allActivities() {
  return companies.flatMap((company) => company.atividades.map(decorateActivity));
}

function pageOf<T>(items: T[], page = 1, pageSize = 20): PageResult<T> {
  const start = (page - 1) * pageSize;
  return { page, pageSize, total: items.length, items: items.slice(start, start + pageSize) };
}

function daysSince(value: string | null) {
  if (!value) return Number.POSITIVE_INFINITY;
  return (Date.now() - new Date(value).getTime()) / 86_400_000;
}

export const mockCrm = {
  catalogos: (): Catalogos => ({
    stages,
    sources,
    lossReasons,
    activityTypes,
    objectionTypes,
  }),
  responsaveis: () => responsaveis,
  empresasResumo: (): EmpresasResumo => {
    const ativas = companies.filter((item) => item.oportunidade?.stage.kind !== "perdido");
    const abertas = companies.filter((item) => item.oportunidade?.stage.kind === "aberto");
    return {
      total: ativas.length,
      potencialAlto: ativas.filter((item) => item.potencial === "alto").length,
      semDecisor: ativas.filter((item) => !item.temDecisor).length,
      semProxima: abertas.filter((item) => !item.proximaAtividade && !item.oportunidade?.semProximaAcao).length,
      naoContatadas: ativas.filter((item) => item.oportunidade?.stage.slug === "nao-contatado").length,
      semRetorno: abertas.filter(
        (item) => item.oportunidade?.stage.slug !== "nao-contatado" && daysSince(item.oportunidade?.ultimoContatoEm ?? null) >= 7,
      ).length,
      perdidas: companies.filter((item) => item.oportunidade?.stage.kind === "perdido").length,
    };
  },
  empresas: (params: Record<string, string | number | undefined>): PageResult<CompanyListItem> => {
    const q = String(params.q ?? "").trim().toLowerCase();
    let items = companies.filter((item) => {
      if (q && ![item.nome, item.cidade, item.cnpj ?? "", item.sistemaAtual].join(" ").toLowerCase().includes(q)) return false;
      if (params.potencial && item.potencial !== params.potencial) return false;
      if (params.interesse && item.interesse !== params.interesse) return false;
      if (params.sourceId && item.source?.id !== params.sourceId) return false;
      if (params.perdidas === "true" && item.oportunidade?.stage.kind !== "perdido") return false;
      if (params.perdidas !== "true" && !params.stageId && item.oportunidade?.stage.kind === "perdido") return false;
      if (params.stageId && item.oportunidade?.stage.id !== params.stageId) return false;
      if (params.semDecisor === "true" && item.temDecisor) return false;
      if (params.semProxima === "true") {
        const aberta = item.oportunidade?.stage.kind === "aberto";
        if (!aberta || item.proximaAtividade || item.oportunidade?.semProximaAcao) return false;
      }
      if (params.semRetorno === "true") {
        const stage = item.oportunidade?.stage;
        if (!stage || stage.kind !== "aberto" || stage.slug === "nao-contatado") return false;
        if (daysSince(item.oportunidade?.ultimoContatoEm ?? null) < 7) return false;
      }
      return true;
    });
    const sort = String(params.sort ?? "potencial");
    const rank = { alto: 0, medio: 1, baixo: 2 };
    items = [...items].sort((a, b) => {
      if (sort === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
      if (sort === "createdAt") return b.id.localeCompare(a.id);
      return rank[a.potencial] - rank[b.potencial] || a.nome.localeCompare(b.nome, "pt-BR");
    });
    return pageOf(items.map(listItem), Number(params.page ?? 1), Number(params.pageSize ?? 20));
  },
  empresa: (id: string) => {
    const found = companies.find((item) => item.id === id);
    if (!found) throw new Error("Imobiliária não encontrada.");
    return {
      ...found,
      atividades: found.atividades.map(decorateActivity),
      proximaAtividade: found.proximaAtividade ? decorateActivity(found.proximaAtividade) : null,
    };
  },
  funil: (): Funil => ({
    stages: stages.filter((stage) => stage.ativo && stage.kind !== "perdido").map((stage) => ({
      ...stage,
      cards: companies
        .filter((item) => item.oportunidade?.stage.id === stage.id)
        .map((item) => ({
          id: item.oportunidade?.id ?? item.id,
          companyId: item.id,
          nome: item.nome,
          cidade: item.cidade,
          estado: item.estado,
          potencial: item.potencial,
          contatoPrincipal: item.contatos.find((contato) => contato.principal)?.nome ?? "",
          telefone: item.contatos.find((contato) => contato.principal)?.telefone ?? "",
          whatsapp: item.contatos.find((contato) => contato.principal)?.whatsapp ?? "",
          sistemaAtual: item.sistemaAtual,
          responsavel: item.oportunidade?.responsavel ?? null,
          ultimoContatoEm: item.oportunidade?.ultimoContatoEm ?? null,
          proximaAtividade: item.proximaAtividade ? decorateActivity(item.proximaAtividade) : null,
          semProximaAcao: item.oportunidade?.semProximaAcao ?? "",
          origem: item.source?.nome ?? "",
        })),
    })),
  }),
  atividadesResumo: (): AtividadesResumo => {
    const items = allActivities();
    return {
      pendentes: items.filter((item) => item.status === "pendente").length,
      hoje: items.filter((item) => item.hoje).length,
      atrasadas: items.filter((item) => item.atrasada).length,
      concluidas: items.filter((item) => item.status === "concluida").length,
    };
  },
  atividades: (params: Record<string, string | number | undefined>): PageResult<Activity> => {
    const q = String(params.q ?? "").trim().toLowerCase();
    const items = allActivities().filter((item) => {
      if (
        q &&
        ![item.titulo, item.descricao, item.company?.nome ?? "", item.contact?.nome ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (params.status && item.status !== params.status) return false;
      if (params.typeId && item.typeId !== params.typeId) return false;
      if (params.responsavelId && item.responsavel?.id !== params.responsavelId) return false;
      if (params.recorte === "hoje" && !item.hoje) return false;
      if (params.recorte === "atrasada" && !item.atrasada) return false;
      if (!params.recorte && params.de && item.data.slice(0, 10) < String(params.de)) return false;
      if (!params.recorte && params.ate && item.data.slice(0, 10) > String(params.ate)) return false;
      return true;
    });
    return pageOf(items, Number(params.page ?? 1), Number(params.pageSize ?? 20));
  },
  dashboard: (): Dashboard => {
    const resumo = mockCrm.empresasResumo();
    const atividades = mockCrm.atividadesResumo();
    const convertidas = companies.filter((item) => item.oportunidade?.stage.kind === "convertido").length;
    const perdidas = companies.filter((item) => item.oportunidade?.stage.kind === "perdido").length;
    const meses = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    });
    return {
      indicadores: {
        totalImobiliarias: companies.length,
        oportunidadesEmAndamento: companies.filter((item) => item.oportunidade?.stage.kind === "aberto").length,
        demonstracoesMes: companies.filter((item) =>
          ["demonstracao-agendada", "demonstracao-realizada"].includes(item.oportunidade?.stage.slug ?? ""),
        ).length,
        convertidosMes: convertidas,
        atividadesPendentes: atividades.pendentes,
        followUpsAtrasados: atividades.atrasadas,
        taxaConversao: convertidas + perdidas === 0 ? 0 : Math.round((convertidas / (convertidas + perdidas)) * 100),
        contatosRealizados: companies.filter((item) => item.oportunidade?.ultimoContatoEm).length,
        semRetorno: resumo.semRetorno,
        receitaMensal: 0,
        receitaDisponivel: false,
      },
      porOrigem: sources
        .map((source) => ({
          id: source.id,
          nome: source.nome,
          total: companies.filter((item) => item.source?.id === source.id).length,
        }))
        .filter((item) => item.total > 0),
      motivosPerda: [{ id: "loss-1", nome: "Já utiliza outro CRM", total: perdidas }],
      porEtapa: stages.map((stage) => ({
        id: stage.id,
        nome: stage.nome,
        total: companies.filter((item) => item.oportunidade?.stage.id === stage.id).length,
      })),
      objecoes: objectionTypes.slice(0, 3).map((item, index) => ({
        id: item.id,
        nome: item.nome,
        total: 3 - index,
      })),
      conversoesPorMes: meses.map((mes, index) => ({ mes, total: index === 5 ? convertidas : index % 2 })),
      conquistasPorMes: meses.map((mes, index) => ({ mes, total: index === 5 ? 4 : 1 + (index % 3) })),
    };
  },
  meta: (periodo: string): GoalView => ({
    periodo,
    meta: goal,
    realizado: {
      prospectadas: companies.length,
      primeirosContatos: companies.filter((item) => item.oportunidade?.stage.slug !== "nao-contatado").length,
      demonstracoes: companies.filter((item) =>
        ["demonstracao-realizada", "proposta-enviada", "cliente-convertido"].includes(item.oportunidade?.stage.slug ?? ""),
      ).length,
      propostas: companies.filter((item) =>
        ["proposta-enviada", "cliente-convertido"].includes(item.oportunidade?.stage.slug ?? ""),
      ).length,
      convertidos: companies.filter((item) => item.oportunidade?.stage.kind === "convertido").length,
    },
  }),
  saveMeta: (body: Record<string, unknown>) => {
    goal = {
      prospectadas: Number(body.prospectadas ?? goal.prospectadas),
      primeirosContatos: Number(body.primeirosContatos ?? goal.primeirosContatos),
      demonstracoes: Number(body.demonstracoes ?? goal.demonstracoes),
      propostas: Number(body.propostas ?? goal.propostas),
      convertidos: Number(body.convertidos ?? goal.convertidos),
    };
    return mockCrm.meta(String(body.periodo ?? ""));
  },
  createEmpresa: (body: Record<string, unknown>) => {
    const id = `emp-${Date.now()}`;
    const created = buildCompany({
      id,
      nome: String(body.nome ?? "Nova imobiliária"),
      cidade: String(body.cidade ?? ""),
      estado: String(body.estado ?? ""),
      sistema: String(body.sistemaAtual ?? ""),
      potencial: (body.potencial as Potencial) || "medio",
      interesse: (body.interesse as Potencial) || "medio",
      sourceId: String(body.sourceId ?? ""),
      stageId: "st-nao",
      responsavelId: String(body.responsavelId ?? "resp-1"),
      corretores: Number(body.qtdCorretores ?? 0),
      ultimoContato: null,
      contato: String(body.whatsapp ?? "").trim()
        ? { nome: "Contato principal", cargo: "", decisor: false }
        : undefined,
    });
    const whatsapp = String(body.whatsapp ?? "").trim();
    const withPhone = whatsapp
      ? {
          ...created,
          contatos: created.contatos.map((item) => ({ ...item, whatsapp, telefone: whatsapp })),
        }
      : created;
    companies = [withPhone, ...companies];
    return withPhone;
  },
  updateEmpresa: (id: string, body: Record<string, unknown>) => {
    companies = companies.map((item) =>
      item.id === id
        ? {
            ...item,
            nome: String(body.nome ?? item.nome),
            cnpj: body.cnpj === undefined ? item.cnpj : String(body.cnpj || "") || null,
            cidade: String(body.cidade ?? item.cidade),
            estado: String(body.estado ?? item.estado),
            site: String(body.site ?? item.site),
            contatos:
              body.whatsapp === undefined
                ? item.contatos
                : item.contatos.some((contato) => contato.principal)
                  ? item.contatos.map((contato) =>
                      contato.principal ? { ...contato, whatsapp: String(body.whatsapp ?? "") } : contato,
                    )
                  : String(body.whatsapp ?? "").trim()
                    ? [
                        {
                          id: `${item.id}-ct`,
                          companyId: item.id,
                          nome: "Contato principal",
                          cargo: "",
                          telefone: String(body.whatsapp ?? ""),
                          whatsapp: String(body.whatsapp ?? ""),
                          email: "",
                          observacoes: "",
                          principal: true,
                          decisor: false,
                        },
                        ...item.contatos,
                      ]
                    : item.contatos,
            instagram: String(body.instagram ?? item.instagram),
            qtdCorretores: body.qtdCorretores === undefined ? item.qtdCorretores : body.qtdCorretores == null ? null : Number(body.qtdCorretores),
            sistemaAtual: String(body.sistemaAtual ?? item.sistemaAtual),
            source: body.sourceId === undefined ? item.source : sourceById(String(body.sourceId || "")),
            observacoes: String(body.observacoes ?? item.observacoes),
            potencial: (body.potencial as Potencial) || item.potencial,
            interesse: (body.interesse as Potencial) || item.interesse,
            oportunidade: item.oportunidade
              ? {
                  ...item.oportunidade,
                  responsavel: body.responsavelId
                    ? responsaveis.find((resp) => resp.id === body.responsavelId) ?? item.oportunidade.responsavel
                    : item.oportunidade.responsavel,
                }
              : item.oportunidade,
          }
        : item,
    );
    return mockCrm.empresa(id);
  },
  deleteEmpresa: (id: string) => {
    companies = companies.filter((item) => item.id !== id);
    return { ok: true };
  },
  move: (opportunityId: string, body: Record<string, unknown>) => {
    const stage = stageById(String(body.stageId ?? ""));
    companies = companies.map((item) =>
      item.oportunidade?.id === opportunityId
        ? {
            ...item,
            oportunidade: {
              ...item.oportunidade,
              stage,
              semProximaAcao: String(body.semProximaAcao ?? item.oportunidade.semProximaAcao),
            },
          }
        : item,
    );
    const found = companies.find((item) => item.oportunidade?.id === opportunityId);
    if (!found) throw new Error("Oportunidade não encontrada.");
    return found;
  },
  createContato: (companyId: string, body: Record<string, unknown>) => {
    const created: Contact = {
      id: `ct-${Date.now()}`,
      companyId,
      nome: String(body.nome ?? ""),
      cargo: String(body.cargo ?? ""),
      telefone: String(body.telefone ?? ""),
      whatsapp: String(body.whatsapp ?? ""),
      email: String(body.email ?? ""),
      observacoes: String(body.observacoes ?? ""),
      principal: Boolean(body.principal),
      decisor: Boolean(body.decisor),
    };
    companies = companies.map((item) =>
      item.id === companyId
        ? {
            ...item,
            contatos: [...item.contatos, created],
            temDecisor: item.temDecisor || created.decisor,
          }
        : item,
    );
    return created;
  },
  updateContato: (id: string, body: Record<string, unknown>) => {
    let updated: Contact | null = null;
    companies = companies.map((company) => ({
      ...company,
      contatos: company.contatos.map((item) => {
        if (item.id !== id) return item;
        updated = {
          ...item,
          nome: String(body.nome ?? item.nome),
          cargo: String(body.cargo ?? item.cargo),
          telefone: String(body.telefone ?? item.telefone),
          whatsapp: String(body.whatsapp ?? item.whatsapp),
          email: String(body.email ?? item.email),
          observacoes: String(body.observacoes ?? item.observacoes),
          principal: Boolean(body.principal),
          decisor: Boolean(body.decisor),
        };
        return updated;
      }),
    }));
    if (!updated) throw new Error("Contato não encontrado.");
    return updated;
  },
  deleteContato: (id: string) => {
    companies = companies.map((company) => {
      const contatos = company.contatos.filter((item) => item.id !== id);
      return { ...company, contatos, temDecisor: contatos.some((item) => item.decisor) };
    });
    return { ok: true };
  },
  createInteracao: (companyId: string, body: Record<string, unknown>) => {
    companies = companies.map((item) =>
      item.id === companyId
        ? {
            ...item,
            interacoes: [
              {
                id: `in-${Date.now()}`,
                tipo: String(body.tipo ?? "outra"),
                descricao: String(body.descricao ?? ""),
                ocorreuEm: String(body.ocorreuEm ?? new Date().toISOString()),
                autor: { id: "resp-1", name: "Marina Alves" },
                contact: null,
              },
              ...item.interacoes,
            ],
          }
        : item,
    );
    return { ok: true };
  },
  createObjecao: (companyId: string, body: Record<string, unknown>) => {
    companies = companies.map((item) =>
      item.id === companyId
        ? {
            ...item,
            objecoes: [
              {
                id: `ob-${Date.now()}`,
                descricao: String(body.descricao ?? ""),
                observacoes: String(body.observacoes ?? ""),
                createdAt: new Date().toISOString(),
                type: objectionTypes.find((tipo) => tipo.id === body.typeId) ?? null,
                contact: null,
                autor: { id: "resp-1", name: "Marina Alves" },
              },
              ...item.objecoes,
            ],
          }
        : item,
    );
    return { ok: true };
  },
  createAtividade: (body: Record<string, unknown>) => {
    const company = companies.find((item) => item.id === body.companyId);
    if (!company) throw new Error("Imobiliária não encontrada.");
    const created: Activity = {
      id: `at-${Date.now()}`,
      companyId: company.id,
      contactId: null,
      typeId: String(body.typeId ?? ""),
      titulo: String(body.titulo ?? ""),
      descricao: String(body.descricao ?? ""),
      data: String(body.data ?? day(0)),
      horario: String(body.horario ?? ""),
      status: "pendente",
      type: activityTypes.find((item) => item.id === body.typeId),
      company: { id: company.id, nome: company.nome, cidade: company.cidade, estado: company.estado },
      contact: null,
      responsavel: responsaveis.find((item) => item.id === body.responsavelId) ?? responsaveis[0],
    };
    companies = companies.map((item) =>
      item.id === company.id
        ? { ...item, atividades: [created, ...item.atividades], proximaAtividade: created }
        : item,
    );
    return decorateActivity(created);
  },
  updateAtividade: (id: string, body: Record<string, unknown>) => {
    let updated: Activity | null = null;
    companies = companies.map((company) => {
      const atividades = company.atividades.map((item) => {
        if (item.id !== id) return item;
        updated = {
          ...item,
          titulo: String(body.titulo ?? item.titulo),
          descricao: String(body.descricao ?? item.descricao),
          data: String(body.data ?? item.data),
          horario: String(body.horario ?? item.horario),
          typeId: String(body.typeId ?? item.typeId),
        };
        return updated;
      });
      return { ...company, atividades, proximaAtividade: atividades.find((item) => item.status === "pendente") ?? null };
    });
    if (!updated) throw new Error("Atividade não encontrada.");
    return decorateActivity(updated);
  },
  createCatalogItem: (path: string, body: Record<string, unknown>) => {
    const nome = String(body.nome ?? "Novo item");
    if (path === "etapas") {
      const stage: Stage = {
        id: `st-${Date.now()}`,
        slug: nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `etapa-${Date.now()}`,
        nome,
        ordem: Math.max(0, ...stages.map((item) => item.ordem)) + 1,
        cor: String(body.cor ?? "#079ED4"),
        kind: body.kind === "convertido" || body.kind === "perdido" ? body.kind : "aberto",
        ativo: true,
      };
      stages.push(stage);
      return stage;
    }
    const item = { id: `${path}-${Date.now()}`, nome, ativo: true };
    if (path === "origens") sources.push(item);
    if (path === "motivos-perda") lossReasons.push(item);
    if (path === "tipos-atividade") activityTypes.push(item);
    if (path === "tipos-objecao") objectionTypes.push(item);
    return item;
  },
  updateCatalogItem: (path: string, id: string, body: Record<string, unknown>) => {
    const stage = stages.find((entry) => entry.id === id);
    if (stage) {
      const nextKind = body.kind === "convertido" || body.kind === "perdido" || body.kind === "aberto" ? body.kind : stage.kind;
      const nextAtivo = typeof body.ativo === "boolean" ? body.ativo : stage.ativo;
      if (stage.ativo && (!nextAtivo || nextKind !== stage.kind)) {
        const remaining = stages.filter((item) => item.ativo && item.kind === stage.kind && item.id !== stage.id);
        if (remaining.length === 0) throw new Error("Mantenha ao menos uma etapa deste tipo no funil.");
      }
      if (stage.ativo && !nextAtivo) {
        const fallback = stages.filter((item) => item.ativo && item.kind === "aberto" && item.id !== stage.id).sort((a, b) => a.ordem - b.ordem)[0];
        if (!fallback) throw new Error("Mantenha ao menos uma etapa aberta no funil.");
        companies = companies.map((company) => {
          if (company.oportunidade?.stage.id !== stage.id) return company;
          return { ...company, oportunidade: { ...company.oportunidade, stage: fallback } };
        });
      }
      if (typeof body.nome === "string") stage.nome = body.nome;
      if (typeof body.cor === "string") stage.cor = body.cor;
      if (typeof body.ordem === "number") stage.ordem = body.ordem;
      stage.kind = nextKind;
      stage.ativo = nextAtivo;
      return stage;
    }
    const lists = [sources, lossReasons, activityTypes, objectionTypes];
    for (const list of lists) {
      const item = list.find((entry) => entry.id === id);
      if (!item) continue;
      if (typeof body.nome === "string") item.nome = body.nome;
      if (typeof body.ativo === "boolean") item.ativo = body.ativo;
      return item;
    }
    return { id, path, ...body };
  },
  reorderEtapas: (ids: string[]) => {
    ids.forEach((id, index) => {
      const stage = stages.find((item) => item.id === id);
      if (stage) stage.ordem = index + 1;
    });
    return [...stages].sort((a, b) => a.ordem - b.ordem);
  },
  restoreEtapasPadrao: () => {
    const defaults: Stage[] = [
      { id: "st-nao", slug: "nao-contatado", nome: "Não contatado", ordem: 1, cor: "#64748B", kind: "aberto", ativo: true },
      { id: "st-primeiro", slug: "primeiro-contato", nome: "Primeiro contato", ordem: 2, cor: "#079ED4", kind: "aberto", ativo: true },
      { id: "st-negociacao", slug: "em-negociacao", nome: "Em negociação", ordem: 3, cor: "#0EA5E9", kind: "aberto", ativo: true },
      { id: "st-demo-ag", slug: "demonstracao-agendada", nome: "Demonstração agendada", ordem: 4, cor: "#8B5CF6", kind: "aberto", ativo: true },
      { id: "st-demo-ok", slug: "demonstracao-realizada", nome: "Demonstração realizada", ordem: 5, cor: "#6366F1", kind: "aberto", ativo: true },
      { id: "st-proposta", slug: "proposta-enviada", nome: "Proposta enviada", ordem: 6, cor: "#F59E0B", kind: "aberto", ativo: true },
      { id: "st-convertido", slug: "cliente-convertido", nome: "Cliente convertido", ordem: 7, cor: "#10B981", kind: "convertido", ativo: true },
      { id: "st-perdido", slug: "perdido", nome: "Perdido", ordem: 8, cor: "#EF4444", kind: "perdido", ativo: true },
    ];
    for (const padrao of defaults) {
      const existing = stages.find((item) => item.slug === padrao.slug);
      if (existing) Object.assign(existing, padrao, { id: existing.id });
      else stages.push({ ...padrao });
    }
    const custom = stages.filter((item) => !defaults.some((padrao) => padrao.slug === item.slug)).sort((a, b) => a.ordem - b.ordem);
    custom.forEach((item, index) => {
      item.ordem = defaults.length + index + 1;
    });
    return [...stages].sort((a, b) => a.ordem - b.ordem);
  },
  setActivityStatus: (id: string, status: Activity["status"]) => {
    companies = companies.map((company) => {
      const atividades = company.atividades.map((item) => (item.id === id ? { ...item, status } : item));
      return {
        ...company,
        atividades,
        proximaAtividade: atividades.find((item) => item.status === "pendente") ?? null,
      };
    });
    return { ok: true };
  },
};
