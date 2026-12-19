import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/prospeccao")({
  beforeLoad: () => {
    throw redirect({ to: "/crm-comercial" });
  },
});
