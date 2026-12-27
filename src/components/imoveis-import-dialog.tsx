import { useMemo, useState } from "react";
import { Check, FileSpreadsheet, Upload } from "lucide-react";
import { UploadCard, UploadDropzone } from "@/components/upload-card";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";
import { importarImoveisPlanilha } from "@/lib/empreendimentos-api";
import {
  baixarModeloImoveis,
  lerPlanilhaImoveis,
  type LinhaImovelPlanilha,
} from "@/lib/imoveis-planilha";

export function ImoveisImportDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}) {
  const [linhas, setLinhas] = useState<LinhaImovelPlanilha[]>([]);
  const [arquivo, setArquivo] = useState("");
  const [busy, setBusy] = useState(false);

  const validas = useMemo(
    () =>
      linhas.filter(
        (linha) =>
          linha.nome.length >= 2 &&
          /^CST\d+$/i.test(linha.construtora) &&
          /^USR\d+$/i.test(linha.corretor),
      ),
    [linhas],
  );

  function reset() {
    setLinhas([]);
    setArquivo("");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const lidas = await lerPlanilhaImoveis(file);
      if (!lidas.length) {
        toast.error("A planilha não tem linhas de imóvel.");
        return;
      }
      setLinhas(lidas);
      setArquivo(file.name);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível ler a planilha.");
    }
  }

  async function importar() {
    if (!validas.length) {
      toast.error("Nenhuma linha válida. Confira CST da construtora e USR do corretor.");
      return;
    }
    setBusy(true);
    try {
      const result = await importarImoveisPlanilha(
        validas.map((linha) => ({
          nome: linha.nome,
          construtora: linha.construtora,
          corretor: linha.corretor,
          cidade: linha.cidade || undefined,
          endereco: linha.endereco || undefined,
          tipo: linha.tipo || undefined,
        })),
      );
      if (result.erros.length) {
        toast.error(
          `${result.criados} imóvel(is) importado(s). ${result.erros.length} linha(s) com erro.`,
        );
      } else {
        toast.success(`${result.criados} imóvel(is) importado(s).`);
      }
      onImported();
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível importar a planilha.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="flex-row items-start gap-3 space-y-0 border-b px-6 py-5 text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#079ed4] text-white">
            <Upload className="size-5" />
          </span>
          <div>
            <DialogTitle>Importar imóveis</DialogTitle>
            <DialogDescription className="mt-1">
              Use o padrão abaixo para o arquivo ser lido corretamente. Excel (.xlsx) ou CSV.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-4 overflow-auto px-6 py-5 text-sm">
          <div className="overflow-hidden rounded-2xl border">
            <div className="border-b px-4 py-3">
              <p className="font-semibold">Colunas, nessa ordem</p>
              <p className="text-xs text-muted-foreground">
                A primeira linha do modelo já traz esses títulos.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#079ed4]/10 text-left text-[#075a82]">
                    <th className="px-3 py-2 font-medium">Imóvel</th>
                    <th className="px-3 py-2 font-medium">Endereço</th>
                    <th className="px-3 py-2 font-medium">Cidade</th>
                    <th className="px-3 py-2 font-medium">Tipo</th>
                    <th className="px-3 py-2 font-medium">Construtora</th>
                    <th className="px-3 py-2 font-medium">Corretor</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="px-3 py-2.5">Residencial Vida</td>
                    <td className="px-3 py-2.5">Rua das Flores, 120</td>
                    <td className="px-3 py-2.5">Recife</td>
                    <td className="px-3 py-2.5">Apartamento</td>
                    <td className="px-3 py-2.5">CST01</td>
                    <td className="px-3 py-2.5">USR01</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <ul className="space-y-3 rounded-2xl border px-4 py-3 text-muted-foreground">
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
              <span>
                O imóvel só entra se a coluna Construtora tiver o identificador visível da construtora, como CST01.
              </span>
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
              <span>
                O corretor entra pelo mesmo identificador das vendas, como USR01. O nome não vincula.
              </span>
            </li>
          </ul>

          <UploadCard
            icon={<FileSpreadsheet className="size-4" />}
            title="Planilha"
            description="Excel ou CSV com os imóveis."
          >
            <UploadDropzone
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              title="Arraste a planilha ou clique para enviar"
              hint="Um imóvel por linha"
              formats="XLSX, XLS ou CSV"
              fileName={arquivo || null}
              onFiles={(files) => void onFile(files[0])}
            />
          </UploadCard>
          {linhas.length ? (
            <p className="text-xs text-muted-foreground">
              {validas.length} de {linhas.length} linha(s) pronta(s) para importar.
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
          <Button type="button" variant="outline" className="rounded-full" onClick={baixarModeloImoveis}>
            <FileSpreadsheet className="size-4" />
            Baixar modelo Excel
          </Button>
          <Button type="button" className="rounded-full" disabled={busy || !validas.length} onClick={() => void importar()}>
            {busy ? "Importando..." : `Importar ${validas.length || ""}`.trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
