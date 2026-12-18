import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { ModulePageTransition } from "@/components/operacao-ui";

export const Route = createFileRoute("/_app/captacao")({
  beforeLoad: ({ location }) => {
    if (location.pathname === "/captacao" || location.pathname === "/captacao/") {
      throw redirect({ to: "/imoveis" });
    }
  },
  component: CaptacaoLayout,
});

function CaptacaoLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <ModulePageTransition pathname={pathname}>
      <Outlet />
    </ModulePageTransition>
  );
}
