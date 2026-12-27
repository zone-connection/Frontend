import { useEffect, useState, type CSSProperties } from "react";
import { brl } from "@/lib/crm-types";
import {
  resolvePropostaVisualPalette,
  type PropostaVisualPalette,
} from "@/lib/proposta-pdf-visual";
import {
  PROPOSTA_EVOLUCAO_OBSERVACAO,
  PROPOSTA_IGPM_TEXTO,
  PROPOSTA_INCC_TEXTO,
  itensDespesasProposta,
  propostaTemDespesas,
  type PropostaDespesas,
} from "@/lib/propostas-api";
import {
  ehDestaqueComposicao,
  indiceOrdemValor,
  valorParcelaCaixa,
} from "@/lib/proposta-valores-ordem";

export type RelatorioLinha = {
  qtd: string;
  descricao: string;
  valor: string;
  subtotal: string;
  data?: string;
  chave?: string;
};

export function ordenarLinhasRelatorio(linhas: RelatorioLinha[]) {
  return [...linhas].sort((a, b) => {
    return indiceOrdemValor(a.chave ?? "") - indiceOrdemValor(b.chave ?? "");
  });
}

function splitAgencyName(name: string) {
  const trimmed = name.trim() || "Imobiliária";
  const match = trimmed.match(/^(imobili[áa]ria)\s+(.+)$/i);
  if (match?.[1] && match[2]) {
    return {
      kicker: match[1].toUpperCase(),
      display: match[2],
    };
  }
  return { kicker: "IMOBILIÁRIA", display: trimmed };
}

export function PropostaRelatorioSheet({
  companyName,
  logoUrl,
  codigo,
  data,
  clienteNome,
  segundoProponente,
  subtituloImobiliaria,
  linhas,
  total,
  desconto,
  valorNegociado,
  parcelaCaixa,
  despesas,
  accent,
}: {
  companyName: string;
  logoUrl?: string | null;
  codigo: string;
  data: string;
  clienteNome: string;
  segundoProponente?: string | null;
  subtituloImobiliaria: string;
  linhas: RelatorioLinha[];
  total: number;
  desconto: number;
  valorNegociado: number;
  parcelaCaixa?: number | null;
  despesas?: PropostaDespesas | null;
  accent?: string | null;
}) {
  const visiveis = ordenarLinhasRelatorio(linhas).filter(
    (linha) => linha.chave !== "parcelaCaixa",
  );
  const parcelaCaixaVisivel = valorParcelaCaixa(parcelaCaixa);
  const { kicker, display } = splitAgencyName(companyName);
  const [palette, setPalette] = useState<PropostaVisualPalette | null>(null);

  useEffect(() => {
    let cancelled = false;
    void resolvePropostaVisualPalette(logoUrl, accent).then((next) => {
      if (!cancelled) setPalette(next);
    });
    return () => {
      cancelled = true;
    };
  }, [logoUrl, accent]);

  const tone = palette ?? {
    ink: "#0B3148",
    header: "#05749E",
    accent: "#079ED4",
    accentDeep: "#0689b8",
    mist: "#D3EBF5",
    muted: "#5C6B76",
    wash: "#E7F4FA",
    page: "#F4F7F8",
    line: "#E2E8EC",
    divider: "#079ED4",
    destaque: "#D6ECF6",
  };
  const style = {
    "--pv-ink": tone.ink,
    "--pv-header": tone.header,
    "--pv-accent": tone.accent,
    "--pv-deep": tone.accentDeep,
    "--pv-mist": tone.mist,
    "--pv-muted": tone.muted,
    "--pv-wash": tone.wash,
    "--pv-page": tone.page,
    "--pv-line": tone.line,
    "--pv-divider": tone.divider,
    "--pv-destaque": tone.destaque,
  } as CSSProperties;

  return (
    <div
      className="overflow-hidden rounded-xl border border-[var(--pv-line)] bg-[var(--pv-page)] text-[var(--pv-ink)] shadow-sm"
      style={style}
    >
      <header className="relative overflow-hidden bg-[var(--pv-header)] px-8 py-8 text-white">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-[46%]"
          style={{
            background: `linear-gradient(115deg, transparent 0%, transparent 28%, ${tone.accent} 28%, ${tone.accentDeep} 72%, ${tone.header} 100%)`,
          }}
        />
        <div className="relative flex items-start justify-between gap-6">
          <div className="min-w-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                className="mb-3 h-10 w-auto rounded-md bg-white object-contain px-2 py-1"
              />
            ) : null}
            <p className="text-[10px] font-medium tracking-[0.42em] text-[var(--pv-mist)]">
              {kicker}
            </p>
            <h2 className="mt-1 font-serif text-[34px] font-normal leading-none tracking-wide">
              {display}
            </h2>
            <p className="mt-5 font-serif text-[13px] italic leading-snug text-[var(--pv-mist)]">
              Mais que imóveis,
              <br />
              realizamos conexões.
            </p>
          </div>
          <div className="relative shrink-0 pt-4 text-right">
            <span
              className="absolute -left-8 top-3 h-16 w-px"
              style={{ backgroundColor: tone.mist, opacity: 0.7 }}
            />
            <p className="text-[10px] font-medium tracking-[0.22em] text-[var(--pv-mist)]">
              TRANSPARÊNCIA
            </p>
            <p className="mt-1 text-[10px] font-medium tracking-[0.22em] text-[var(--pv-mist)]">
              EM CADA ETAPA.
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-8 px-8 py-8">
        <div className="grid grid-cols-2 gap-8">
          <div>
            <p className="text-[10px] tracking-[0.28em] text-[var(--pv-muted)]">
              PROPOSTA DE COMPRA
            </p>
            <h3 className="mt-2 font-serif text-[26px] font-normal leading-tight tracking-wide">
              {companyName.toUpperCase()}
            </h3>
            <span className="mt-3 block h-px w-9 bg-[var(--pv-ink)]" />
            <p className="mt-4 text-[10px] tracking-[0.2em] text-[var(--pv-muted)]">
              PROPOSTA COMERCIAL
            </p>
            <p className="mt-1 text-[12px] text-[var(--pv-muted)]">
              {data} · {codigo || "----"}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.18em] text-[var(--pv-muted)]">
              IDENTIFICAÇÃO DA IMOBILIÁRIA
            </p>
            <p className="mt-2 text-[13px] font-semibold uppercase">
              {companyName}
            </p>
            <p className="mt-1 text-[12px] uppercase text-[var(--pv-muted)]">
              {subtituloImobiliaria}
            </p>
            <span className="mt-4 block h-px w-full bg-[var(--pv-line)]" />
            <p className="mt-4 text-[10px] tracking-[0.18em] text-[var(--pv-muted)]">
              {segundoProponente?.trim() ? "PROPONENTE 01" : "PROPONENTE"}
            </p>
            <p className="mt-1 text-[9px] tracking-[0.12em] text-[var(--pv-muted)]">
              NOME DO CLIENTE
            </p>
            <p className="mt-1 text-[14px] font-semibold uppercase">
              {clienteNome.trim() || "----"}
            </p>
            {segundoProponente?.trim() ? (
              <>
                <p className="mt-3 text-[10px] tracking-[0.18em] text-[var(--pv-muted)]">
                  PROPONENTE 02
                </p>
                <p className="mt-1 text-[14px] font-semibold uppercase">
                  {segundoProponente.trim()}
                </p>
              </>
            ) : null}
          </div>
        </div>

        <div>
          <p className="text-[13px] tracking-[0.22em] text-[var(--pv-ink)]">
            PLANO DE PAGAMENTO
          </p>
          <p className="mt-1 text-[12px] text-[var(--pv-muted)]">
            Condições e valores da proposta
          </p>

          <div className="mt-4 grid grid-cols-[1.1fr_1fr] overflow-hidden rounded-xl bg-[var(--pv-header)] text-white">
            <div className="px-6 py-6">
              <p className="text-[10px] tracking-[0.2em] text-[var(--pv-mist)]">
                TOTAL DA COMPOSIÇÃO
              </p>
              <span className="mt-2 block h-px w-8 bg-[var(--pv-mist)]" />
              <p className="mt-3 font-serif text-[28px] tabular-nums leading-none">
                {brl(total)}
              </p>
            </div>
            <div className="flex flex-col justify-center gap-4 border-l border-[var(--pv-divider)] px-6 py-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] tracking-[0.14em] text-[var(--pv-mist)]">
                  DESCONTO DO IMÓVEL
                </span>
                <span className="text-[13px] tabular-nums">{brl(desconto)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] tracking-[0.14em] text-[var(--pv-mist)]">
                  VALOR NEGOCIADO
                </span>
                <span className="text-[14px] font-medium tabular-nums">
                  {brl(valorNegociado)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] tracking-[0.14em] text-[var(--pv-mist)]">
                  PARCELA DE FINANCIAMENTO
                </span>
                <span className="text-[14px] font-medium tabular-nums">
                  {brl(parcelaCaixaVisivel)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[var(--pv-wash)] text-[10px] tracking-[0.14em] text-[var(--pv-muted)]">
                  <th className="w-[12%] px-4 py-3 text-left font-medium">
                    QTD
                  </th>
                  <th className="px-3 py-3 text-left font-medium">
                    DESCRIÇÃO
                  </th>
                  <th className="w-[24%] px-4 py-3 text-right font-medium">
                    VALOR
                  </th>
                  <th className="w-[24%] px-4 py-3 text-right font-medium">
                    SUBTOTAL
                  </th>
                </tr>
              </thead>
              <tbody>
                {(visiveis.length
                  ? visiveis
                  : [
                      {
                        qtd: "—",
                        descricao: "NENHUMA COMPOSIÇÃO INFORMADA",
                        valor: "—",
                        subtotal: "—",
                      },
                    ]
                ).map((linha, index) => (
                  <tr
                    key={`${linha.descricao}-${linha.qtd}-${index}`}
                    className="border-t border-[var(--pv-line)]"
                    style={
                      ehDestaqueComposicao(linha.chave)
                        ? { backgroundColor: "var(--pv-destaque)" }
                        : undefined
                    }
                  >
                    <td className="px-4 py-3 tabular-nums">{linha.qtd}</td>
                    <td className="px-3 py-3 font-semibold uppercase">
                      {linha.descricao}
                      {linha.data ? (
                        <span className="mt-0.5 block text-[10px] font-normal normal-case tracking-normal text-[var(--pv-muted)]">
                          {linha.data}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {linha.valor}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {linha.subtotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {despesas && propostaTemDespesas(despesas) ? (
        <DespesasPreview despesas={despesas} />
      ) : null}

      <footer className="flex items-end justify-between gap-4 px-8 pb-6 text-[11px] text-[var(--pv-muted)]">
        <div>
          <p className="tracking-[0.12em]">{companyName.toUpperCase()}</p>
          <p className="font-serif italic">Seu próximo capítulo começa aqui.</p>
        </div>
        <div className="mb-1 flex min-w-0 flex-1 items-center gap-3 px-4">
          <span className="h-px flex-1 bg-[var(--pv-line)]" />
        </div>
        <p className="text-[var(--pv-ink)]">{codigo || "----"}</p>
      </footer>
    </div>
  );
}

function DespesasPreview({ despesas }: { despesas: PropostaDespesas }) {
  const itens = itensDespesasProposta(despesas);
  const temEvolucao =
    (despesas.evolucaoParcelas != null && despesas.evolucaoParcelas > 0) ||
    (despesas.evolucaoInicial != null && despesas.evolucaoInicial > 0) ||
    (despesas.evolucaoFinal != null && despesas.evolucaoFinal > 0);

  return (
    <section className="space-y-5 border-t border-[var(--pv-line)] px-8 py-6">
      <div>
        <p className="text-[13px] tracking-[0.22em] text-[var(--pv-ink)]">
          DESPESAS ADICIONAIS
        </p>
        <p className="mt-1 text-[12px] text-[var(--pv-muted)]">
          {despesas.propostaUsado
            ? "Custos da aquisição"
            : "Custos da aquisição e condições do empreendimento"}
        </p>
      </div>
      {itens.length ? (
        <div className="grid grid-cols-2 gap-3">
          {itens.map((item) => (
            <div
              key={item.label}
              className="rounded-lg bg-[var(--pv-wash)] px-4 py-3"
            >
              <p className="text-[10px] tracking-[0.16em] text-[var(--pv-muted)]">
                {item.label.toUpperCase()}
              </p>
              <p className="mt-1 flex items-baseline gap-2 text-[16px] font-semibold tabular-nums">
                <span>{brl(item.valor ?? 0)}</span>
                {item.gratis ? (
                  <span className="text-[18px] leading-none text-red-700">
                    X{" "}
                    <span className="text-[12px] font-medium">
                      {despesas.propostaUsado ? "Gratuito" : "Grátis"}
                    </span>
                  </span>
                ) : null}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--pv-muted)]">
                {item.descricao}
              </p>
            </div>
          ))}
        </div>
      ) : null}
      {despesas.propostaUsado ? null : (
      <div className="rounded-lg border border-amber-400/70 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-[var(--pv-ink)]">
        <p className="text-[10px] font-semibold tracking-[0.14em] text-amber-800">
          INCC
        </p>
        <p className="mt-1">{PROPOSTA_INCC_TEXTO}</p>
        <p className="mt-3 text-[10px] font-semibold tracking-[0.14em] text-amber-800">
          IGP-M + 1% PÓS-CHAVES
        </p>
        <p className="mt-1">{PROPOSTA_IGPM_TEXTO}</p>
      </div>
      )}
      {temEvolucao ? (
        <div className="space-y-3">
          <p className="text-[13px] tracking-[0.22em] text-[var(--pv-ink)]">
            EVOLUÇÃO DE OBRA
          </p>
          <div className="grid grid-cols-3 gap-3">
            {despesas.evolucaoParcelas != null && despesas.evolucaoParcelas > 0 ? (
              <div className="rounded-lg border border-[var(--pv-line)] px-3 py-2">
                <p className="text-[10px] tracking-[0.12em] text-[var(--pv-muted)]">
                  MESES
                </p>
                <p className="text-[15px] font-semibold tabular-nums">
                  {despesas.evolucaoParcelas}
                </p>
              </div>
            ) : null}
            {despesas.evolucaoInicial != null && despesas.evolucaoInicial > 0 ? (
              <div className="rounded-lg border border-[var(--pv-line)] px-3 py-2">
                <p className="text-[10px] tracking-[0.12em] text-[var(--pv-muted)]">
                  MÊS INICIAL
                </p>
                <p className="text-[15px] font-semibold tabular-nums">
                  {brl(despesas.evolucaoInicial)}
                </p>
              </div>
            ) : null}
            {despesas.evolucaoFinal != null && despesas.evolucaoFinal > 0 ? (
              <div className="rounded-lg border border-[var(--pv-line)] px-3 py-2">
                <p className="text-[10px] tracking-[0.12em] text-[var(--pv-muted)]">
                  MÊS FINAL
                </p>
                <p className="text-[15px] font-semibold tabular-nums">
                  {brl(despesas.evolucaoFinal)}
                </p>
              </div>
            ) : null}
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--pv-muted)]">
            {PROPOSTA_EVOLUCAO_OBSERVACAO}
          </p>
        </div>
      ) : null}
    </section>
  );
}
