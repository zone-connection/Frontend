import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { fetchMetaOAuthStatus, type MetaOAuthStatus } from "@/lib/meta-oauth-api";
import { fetchGrupoZapStatus, type GrupoZapStatus } from "@/lib/grupozap-api";

export const Route = createFileRoute("/_app/conexoes")({
  head: () => ({ meta: [{ title: "Facebook e OLX — Zone Connection" }] }),
  component: ConexoesSomenteLeituraPage,
});

function ConexoesSomenteLeituraPage() {
  const [facebook, setFacebook] = useState<MetaOAuthStatus | null>(null);
  const [olx, setOlx] = useState<GrupoZapStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchMetaOAuthStatus().catch(() => null),
      fetchGrupoZapStatus().catch(() => null),
    ]).then(([meta, grupo]) => {
      if (cancelled) return;
      setFacebook(meta);
      setOlx(grupo);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <PageHeader
        title="Facebook e OLX"
        description="Somente visualização. Esta conta não conecta nem desconecta os canais."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Facebook e Instagram</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : facebook?.connected ? (
              <div>
                <p className="font-medium text-emerald-700 dark:text-emerald-400">Conectado</p>
                <p className="mt-1 text-muted-foreground">
                  {facebook.pageName ?? "Página do Facebook"}
                  {facebook.adAccountName ? ` · ${facebook.adAccountName}` : ""}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">Não conectado.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Grupo OLX</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : olx?.connected ? (
              <p className="font-medium text-emerald-700 dark:text-emerald-400">Conectado</p>
            ) : (
              <p className="text-muted-foreground">Não conectado.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
