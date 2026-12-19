import { ApiError, apiFetch } from "@/lib/api";

export function empreendimentoTipoLabel(tipo: string | null | undefined) {
  return tipo?.trim() || "";
}

export function empreendimentoStatusLabel(status: string | null | undefined) {
  return status?.trim() || "";
}

export function empreendimentoHasLitoral(item: {
  tags?: string[] | null;
}) {
  return (item.tags ?? []).some(
    (tag) => tag.trim().toLocaleLowerCase("pt-BR") === "litoral",
  );
}

export type Empreendimento = {
  id: string;
  nome: string;
  cor: string | null;
  construtoraId: string | null;
  localidadeId: string | null;
  cidade: string | null;
  endereco: string | null;
  tipo: string | null;
  categoriaSiteId?: string | null;
  status: string | null;
  previsaoEntrega: string | null;
  tags: string[];
  observacao: string | null;
  quartos: number | null;
  banheiros: number | null;
  vagas: number | null;
  valorReferencia: number | null;
  iptu?: number | null;
  valorCondominio?: number | null;
  rendaAPartirDe: number | null;
  areaM2: number | null;
  externalUrl: string | null;
  imagemUrl: string | null;
  imagens: string[];
  externalKey: string;
  ativo: boolean;
  visivelNoSite: boolean;
  oruloBuildingId?: number | null;
  oruloStatus?: string | null;
  oruloSyncedAt?: string | null;
  matchTotal?: number;
  matchMuitoCompativeis?: number;
  matchInteressePrevio?: number;
  matchComputedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  imovelId?: string | null;
  construtora: { id: string; nome: string; cor: string | null } | null;
  localidade: { id: string; nome: string } | null;
  vitrine?: EmpreendimentoVitrine | null;
};

export type EmpreendimentoTipologia = {
  nome: string;
  areaM2: number | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  valor: number | null;
  valorM2?: number | null;
  pavimento: string | null;
  plantaUrl?: string | null;
};

export type EmpreendimentoVitrine = {
  headline: string | null;
  descricao: string | null;
  diferenciais: string[];
  lazer: string[];
  infraestrutura?: string[];
  detalhesUnidade?: string[];
  numero: string | null;
  bairro: string | null;
  estado: string | null;
  cep: string | null;
  website?: string | null;
  tourVirtual?: string | null;
  bookUrl?: string | null;
  tabelaValoresUrl?: string | null;
  lancamento?: string | null;
  unidades?: number | null;
  andares?: number | null;
  nomeCondominio?: string | null;
  suites?: number | null;
  areaMax?: number | null;
  valorMax?: number | null;
  valorM2?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  atualizadoEm?: string | null;
  plantas?: string[];
  tipologias?: EmpreendimentoTipologia[];
  tiposUnidade?: string[];
};

export type CreateEmpreendimentoInput = {
  nome: string;
  construtoraId?: string | null;
  cidade?: string;
  cor?: string | null;
  localidadeId?: string | null;
  endereco?: string | null;
  tipo?: string | null;
  categoriaSiteId?: string | null;
  status?: string | null;
  previsaoEntrega?: string | null;
  tags?: string[];
  observacao?: string | null;
  quartos?: number | null;
  banheiros?: number | null;
  vagas?: number | null;
  valorReferencia?: number | null;
  iptu?: number | null;
  valorCondominio?: number | null;
  rendaAPartirDe?: number | null;
  areaM2?: number | null;
  vitrine?: EmpreendimentoVitrine | null;
};

export type UpdateEmpreendimentoInput = {
  nome?: string;
  cor?: string | null;
  construtoraId?: string | null;
  localidadeId?: string | null;
  cidade?: string | null;
  endereco?: string | null;
  tipo?: string | null;
  categoriaSiteId?: string | null;
  status?: string | null;
  previsaoEntrega?: string | null;
  tags?: string[];
  observacao?: string | null;
  quartos?: number | null;
  banheiros?: number | null;
  vagas?: number | null;
  valorReferencia?: number | null;
  iptu?: number | null;
  valorCondominio?: number | null;
  rendaAPartirDe?: number | null;
  areaM2?: number | null;
  externalUrl?: string | null;
  ativo?: boolean;
  visivelNoSite?: boolean;
  vitrine?: EmpreendimentoVitrine | null;
};

export type EmpreendimentoMatchNivel = "muito_compativel" | "compativel";

export type EmpreendimentoMatch = {
  lead: {
    id: string;
    tipo: string;
    nome: string;
    telefone: string;
    cidade: string;
    bairro: string;
    orcamentoMax: number | null;
    quartosMin: number | null;
    vagasMin: number | null;
    tags: string[];
    corretorId: string | null;
    corretor: { id: string; name: string } | null;
  };
  score: number;
  nivel: EmpreendimentoMatchNivel;
  motivos: string[];
  interessePrevio: boolean;
};

export type EmpreendimentoMatchesResult = {
  empreendimentoId: string;
  total: number;
  muitoCompativeis: number;
  comInteressePrevio: number;
  matches: EmpreendimentoMatch[];
};

export async function fetchEmpreendimentoMatches(
  id: string,
): Promise<EmpreendimentoMatchesResult> {
  return apiFetch<EmpreendimentoMatchesResult>(
    `/empreendimentos/${id}/matches`,
  );
}

export async function fetchEmpreendimento(id: string): Promise<Empreendimento> {
  return apiFetch<Empreendimento>(`/empreendimentos/${id}`);
}

export async function fetchEmpreendimentos(params?: {
  construtoraId?: string;
  ativo?: boolean;
  sort?: string;
}): Promise<Empreendimento[]> {
  const qs = new URLSearchParams();
  if (params?.construtoraId) qs.set("construtoraId", params.construtoraId);
  if (params?.ativo !== undefined) qs.set("ativo", String(params.ativo));
  if (params?.sort) qs.set("sort", params.sort);
  const query = qs.toString();
  return apiFetch<Empreendimento[]>(
    `/empreendimentos${query ? `?${query}` : ""}`,
  );
}

export async function importarImoveisPlanilha(itens: Array<{
  nome: string;
  construtora: string;
  corretor: string;
  cidade?: string;
  endereco?: string;
  tipo?: string;
}>) {
  return apiFetch<{
    criados: number;
    erros: Array<{ linha: number; mensagem: string }>;
  }>("/empreendimentos/importar", { method: "POST", body: { itens } });
}

export async function createEmpreendimento(
  input: CreateEmpreendimentoInput,
): Promise<Empreendimento> {
  return apiFetch<Empreendimento>("/empreendimentos", {
    method: "POST",
    body: input,
  });
}

export async function updateEmpreendimento(
  id: string,
  input: UpdateEmpreendimentoInput,
): Promise<Empreendimento> {
  return apiFetch<Empreendimento>(`/empreendimentos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteEmpreendimento(
  id: string,
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/empreendimentos/${id}`, {
    method: "DELETE",
  });
}

export const EMPREENDIMENTO_MAX_IMAGES = 30;
export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp";

export function empreendimentoImagens(item: Empreendimento): string[] {
  if (item.imagens?.length) return item.imagens.slice(0, EMPREENDIMENTO_MAX_IMAGES);
  return item.imagemUrl ? [item.imagemUrl] : [];
}

export function empreendimentoCapa(item: Empreendimento): string | null {
  return item.imagemUrl?.trim() || empreendimentoImagens(item)[0] || null;
}

export function empreendimentoLocalidadeNome(item: Empreendimento) {
  return item.localidade?.nome || item.cidade || "";
}

export type EmpreendimentoPublico = {
  kind?: "empreendimento";
  id?: string;
  nome: string;
  cidade: string | null;
  endereco: string | null;
  tipo: string | null;
  status: string | null;
  badge?: string;
  previsaoEntrega: string | null;
  quartos: number | null;
  banheiros: number | null;
  suites?: number | null;
  vagas: number | null;
  valorReferencia: number | null;
  valor?: number | null;
  areaM2: number | null;
  imagens: string[];
  localidade: string | null;
  construtora: string | null;
  imobiliaria: string;
  tenantSlug: string;
  slug: string;
  logoUrl: string | null;
  telefone: string | null;
  email: string | null;
  imobiliariaEndereco: string | null;
  imobiliariaCidade: string | null;
  creci: string | null;
  cor: string | null;
  vitrine: EmpreendimentoVitrine | null;
  imoveis?: unknown[];
  compartilhador?: {
    nome: string;
    telefone: string | null;
    email: string | null;
    creci: string | null;
    slug: string;
  } | null;
};

export function slugifyPublico(value: string) {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "empreendimento";
}

export function slugifyCorretorPublico(name: string, codigo?: string | null) {
  const nomeSlug = slugifyPublico(name);
  const nome = nomeSlug === "empreendimento" ? "corretor" : nomeSlug;
  const code = codigo?.trim() ? slugifyPublico(codigo) : "";
  const slug = code && code !== "empreendimento" ? `${nome}-${code}` : nome;
  return slug.slice(0, 80);
}

export function empreendimentoShareUrl(
  tenantSlug: string,
  nome: string,
  corretor?: { name: string; codigo?: string | null } | null,
) {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://www.zoneconnection.com.br";
  const base = `${origin}/publico/empreendimento/${encodeURIComponent(tenantSlug)}`;
  const imovel = slugifyPublico(nome);
  if (!corretor?.name?.trim()) return `${base}/${imovel}`;
  return `${base}/${encodeURIComponent(slugifyCorretorPublico(corretor.name, corretor.codigo))}/${imovel}`;
}

export function empreendimentoShareText(
  nome: string,
  corretorNome: string,
  tenantSlug: string,
  corretor?: { name: string; codigo?: string | null } | null,
) {
  return `${nome} | ${corretorNome} - ${empreendimentoShareUrl(tenantSlug, nome, corretor)}`;
}

export function empreendimentoWhatsAppShareUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function empreendimentoEmailShareUrl(nome: string, text: string) {
  return `mailto:?subject=${encodeURIComponent(nome)}&body=${encodeURIComponent(text)}`;
}

export async function fetchEmpreendimentoPublico(
  tenantSlug: string,
  slug: string,
  corretorSlug?: string,
): Promise<EmpreendimentoPublico> {
  const path = corretorSlug
    ? `/publico/empreendimentos/${encodeURIComponent(tenantSlug)}/${encodeURIComponent(corretorSlug)}/${encodeURIComponent(slug)}`
    : `/publico/empreendimentos/${encodeURIComponent(tenantSlug)}/${encodeURIComponent(slug)}`;
  return apiFetch<EmpreendimentoPublico>(path, { skipAuth: true });
}

export async function fetchEmpreendimentoPublicoById(
  id: string,
): Promise<EmpreendimentoPublico> {
  return apiFetch<EmpreendimentoPublico>(`/publico/empreendimentos/${id}`, {
    skipAuth: true,
  });
}

export async function uploadEmpreendimentoImagem(
  id: string,
  file: File,
): Promise<Empreendimento> {
  const data = new FormData();
  data.append("file", file);
  return apiFetch<Empreendimento>(`/empreendimentos/${id}/imagens`, {
    method: "POST",
    body: data,
  });
}

export async function uploadEmpreendimentoBook(
  id: string,
  file: File,
): Promise<{ url: string }> {
  const data = new FormData();
  data.append("file", file);
  return apiFetch<{ url: string }>(`/empreendimentos/${id}/book`, {
    method: "POST",
    body: data,
  });
}

export async function uploadEmpreendimentoPlanta(
  id: string,
  file: File,
): Promise<{ url: string }> {
  const data = new FormData();
  data.append("file", file);
  try {
    return await apiFetch<{ url: string }>(`/empreendimentos/${id}/planta`, {
      method: "POST",
      body: data,
    });
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 404) throw err;
    const before = await fetchEmpreendimento(id);
    const after = await uploadEmpreendimentoImagem(id, file);
    const known = new Set(empreendimentoImagens(before));
    const urls = empreendimentoImagens(after);
    const url = urls.find((item) => !known.has(item)) ?? urls.at(-1);
    if (!url) {
      throw new ApiError("Não foi possível enviar a planta.", 500);
    }
    const index = urls.lastIndexOf(url);
    if (index >= 0) {
      try {
        await deleteEmpreendimentoImagem(id, index);
      } catch {
        // A URL já vale na tipologia; a foto só some da galeria quando o delete roda.
      }
    }
    return { url };
  }
}

export type CategoriaSite = {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  icone: string;
  capaUrl: string | null;
  sortOrder: number;
  ativo: boolean;
};

export const CATEGORIA_ICONES = [
  "home",
  "trending",
  "gavel",
  "building",
  "key",
  "map",
  "bed",
  "sun",
] as const;

export async function fetchCategoriasSite() {
  return apiFetch<CategoriaSite[]>("/empreendimentos/categorias-site");
}

export async function createCategoriaSite(input: {
  nome: string;
  descricao?: string;
  icone?: string;
}) {
  return apiFetch<CategoriaSite>("/empreendimentos/categorias-site", {
    method: "POST",
    body: input,
  });
}

export async function updateCategoriaSite(
  id: string,
  input: { nome?: string; descricao?: string; icone?: string; ativo?: boolean },
) {
  return apiFetch<CategoriaSite>(`/empreendimentos/categorias-site/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export async function deleteCategoriaSite(id: string) {
  return apiFetch<{ ok: boolean }>(`/empreendimentos/categorias-site/${id}`, {
    method: "DELETE",
  });
}

export async function uploadCapaCategoriaSite(id: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  return apiFetch<CategoriaSite>(`/empreendimentos/categorias-site/${id}/capa`, {
    method: "POST",
    body,
  });
}

export async function deleteEmpreendimentoImagem(
  id: string,
  index: number,
): Promise<Empreendimento> {
  return apiFetch<Empreendimento>(`/empreendimentos/${id}/imagens/${index}`, {
    method: "DELETE",
  });
}
