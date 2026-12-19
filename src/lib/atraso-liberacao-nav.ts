import type { Funil } from "@/lib/funis-api";

export const ATRASO_LIBERACAO_NAV_EVENT = "atraso-liberacao-nav";

export function isCacaLeadEnabled(_funil: {
  atrasoLiberacaoAtiva?: boolean;
  atrasoLiberacaoDestino?: string | null;
} | null): boolean {
  return false;
}

/** Some do menu quando o admin desativa o Caça-lead nas automações. */
export function shouldHideCacaLeadNav(funil: {
  atrasoLiberacaoAtiva?: boolean;
  atrasoLiberacaoDestino?: string | null;
} | null): boolean {
  return !isCacaLeadEnabled(funil);
}

export function notifyAtrasoLiberacaoNav(
  funil: Pick<Funil, "atrasoLiberacaoAtiva" | "atrasoLiberacaoDestino">,
) {
  window.dispatchEvent(
    new CustomEvent(ATRASO_LIBERACAO_NAV_EVENT, { detail: funil }),
  );
}

/** A automação de Caça-lead não existe mais. O menu fica oculto. */
export function useHideCacaLeadNav() {
  return { hide: true, ready: true };
}
