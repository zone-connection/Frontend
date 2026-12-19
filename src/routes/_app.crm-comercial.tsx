import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ModulePageTransition } from "@/components/operacao-ui";

export const Route = createFileRoute("/_app/crm-comercial")({
  head: () => ({ meta: [{ title: "Comercial — Zone Connection" }] }),
  component: CrmComercialLayout,
});

function CrmComercialLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <ModulePageTransition pathname={pathname}>
      <Outlet />
    </ModulePageTransition>
  );
}
