import type { Lead } from "@/lib/crm-types";

const CONJUGE_PREVIEW_KEY = "crm-lead-conjuge-preview";

export function localhostConjugePreview() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export function readConjugePreview(leadId: string): {
  temConjuge: boolean;
  conjuge: Lead["conjuge"];
} | null {
  if (!localhostConjugePreview()) return null;
  try {
    const raw = sessionStorage.getItem(CONJUGE_PREVIEW_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<
      string,
      { temConjuge?: boolean; conjuge?: Lead["conjuge"] }
    >;
    const item = all[leadId];
    if (!item) return null;
    return {
      temConjuge: item.temConjuge === true,
      conjuge: item.conjuge ?? null,
    };
  } catch {
    return null;
  }
}

export function writeConjugePreview(
  leadId: string,
  preview: { temConjuge: boolean; conjuge: Lead["conjuge"] },
) {
  if (!localhostConjugePreview()) return;
  let all: Record<string, { temConjuge: boolean; conjuge: Lead["conjuge"] }> = {};
  try {
    const raw = sessionStorage.getItem(CONJUGE_PREVIEW_KEY);
    if (raw) all = JSON.parse(raw) as typeof all;
  } catch {
    all = {};
  }
  all[leadId] = preview;
  sessionStorage.setItem(CONJUGE_PREVIEW_KEY, JSON.stringify(all));
}

export function clearConjugePreview(leadId: string) {
  if (!localhostConjugePreview()) return;
  try {
    const raw = sessionStorage.getItem(CONJUGE_PREVIEW_KEY);
    if (!raw) return;
    const all = JSON.parse(raw) as Record<string, unknown>;
    delete all[leadId];
    sessionStorage.setItem(CONJUGE_PREVIEW_KEY, JSON.stringify(all));
  } catch {
    sessionStorage.removeItem(CONJUGE_PREVIEW_KEY);
  }
}

export function withConjugePreview<T extends { id: string; temConjuge?: boolean; conjuge?: Lead["conjuge"] }>(
  lead: T,
): T {
  const preview = readConjugePreview(lead.id);
  if (!preview) return lead;
  return {
    ...lead,
    temConjuge: preview.temConjuge,
    conjuge: preview.conjuge ?? lead.conjuge ?? null,
  };
}
