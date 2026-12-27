import { apiFetch } from "@/lib/api";

export type GoogleCalendarStatus = {
  configured: boolean;
  connected: boolean;
  googleEmail: string | null;
};

export function fetchGoogleCalendarStatus() {
  return apiFetch<GoogleCalendarStatus>("/integrations/google/status");
}

export function googleCalendarConnectHref() {
  const origin = encodeURIComponent(window.location.origin);
  return `/api/integrations/google/connect?returnOrigin=${origin}`;
}

export function disconnectGoogleCalendar() {
  return apiFetch<{ ok: boolean }>("/integrations/google/disconnect", {
    method: "POST",
  });
}

export function googlePessoalEventId(id: string) {
  return id.startsWith("google:") ? id.slice("google:".length) : null;
}

export function updateGooglePessoalEvent(
  eventId: string,
  input: {
    titulo: string;
    startsAt: string;
    endsAt?: string | null;
    local?: string | null;
    observacoes?: string | null;
  },
) {
  return apiFetch<{ ok: boolean }>(
    `/integrations/google/events/${encodeURIComponent(eventId)}`,
    { method: "PATCH", body: input },
  );
}

export function deleteGooglePessoalEvent(eventId: string) {
  return apiFetch<{ ok: boolean }>(
    `/integrations/google/events/${encodeURIComponent(eventId)}`,
    { method: "DELETE" },
  );
}
