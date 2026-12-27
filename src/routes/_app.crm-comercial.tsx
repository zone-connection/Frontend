import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ModulePageTransition } from "@/components/operacao-ui";
import { crmComercialMockAtivo } from "@/lib/crm-comercial-mock";

export const Route = createFileRoute("/_app/crm-comercial")({
  head: () => ({ meta: [{ title: "Comercial — Zone Connection" }] }),
  component: CrmComercialLayout,
});

function CrmComercialLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <ModulePageTransition pathname={pathname}>
      {crmComercialMockAtivo() ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Dados de exemplo só neste localhost. Staging e produção continuam com os cadastros reais.
        </p>
      ) : null}
      <Outlet />
    </ModulePageTransition>
  );
}
