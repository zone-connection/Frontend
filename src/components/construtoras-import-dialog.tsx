import { useMemo, useRef, useState } from "react";
import { Check, FileSpreadsheet, Upload } from "lucide-react";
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
import {
  importarConstrutorasPlanilha,
  type Construtora,
} from "@/lib/construtoras-api";
import { fetchEnderecoPorCep } from "@/lib/propostas-api";
import { linhaDeEndereco } from "@/lib/cep-lookup";
import {
  baixarModeloConstrutoras,
  CONSTRUTORA_IO_COLUMNS,
  lerPlanilhaConstrutoras,
  validarLinhaConstrutora,
  type LinhaConstrutoraPlanilha,
} from "@/lib/construtoras-planilha";

export function ConstrutorasImportDialog({
  open,
  onOpenChange,
  existentes,
  ccas,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existentes: Construtora[];
  ccas: string[];
  onImported: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [linhas, setLinhas] = useState<LinhaConstrutoraPlanilha[]>([]);
  const [arquivo, setArquivo] = useState("");
  const [busy, setBusy] = useState(false);

  const nomesExistentes = useMemo(
    () =>
      new Set(existentes.map((item) => item.nome.trim().toLocaleLowerCase("pt-BR"))),
    [existentes],
  );

  const linhasValidadas = useMemo(() => {
    const nomesPlanilha = new Set<string>();
    return linhas.map((linha) => {
      const error = validarLinhaConstrutora(linha, {
        nomesExistentes,
        nomesPlanilha,
        ccas,
      });
      if (!error) {
        nomesPlanilha.add(linha.nome.trim().toLocaleLowerCase("pt-BR"));
      }
      return { ...linha, error };
    });
  }, [ccas, linhas, nomesExistentes]);

  const validas = useMemo(
    () => linhasValidadas.filter((linha) => !linha.error),
    [linhasValidadas],
  );

  function reset() {
    setLinhas([]);
    setArquivo("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const lidas = await lerPlanilhaConstrutoras(file);
      if (!lidas.length) {
        toast.error("A planilha não tem linhas de construtora.");
        return;
      }
      setLinhas(lidas);
      setArquivo(file.name);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Não foi possível ler a planilha.",
      );
    }
  }

  async function completarEnderecos(rows: LinhaConstrutoraPlanilha[]) {
    const next: LinhaConstrutoraPlanilha[] = [];
    for (const row of rows) {
      if (row.endereco || !row.cep) {
        next.push(row);
        continue;
      }
      try {
        const endereco = await fetchEnderecoPorCep(row.cep);
        next.push({ ...row, endereco: linhaDeEndereco(endereco) });
      } catch {
        next.push(row);
      }
    }
    return next;
  }

  async function importar() {
    if (!validas.length) {
      toast.error("Nenhuma linha válida. Confira o nome e os demais campos.");
      return;
    }
    setBusy(true);
    try {
      const prontas = await completarEnderecos(validas);
      const result = await importarConstrutorasPlanilha(
        prontas.map((linha) => ({
          nome: linha.nome,
          cca: linha.cca || undefined,
          telefone: linha.telefone || undefined,
          email: linha.email || undefined,
          endereco: linha.endereco || undefined,
          cep: linha.cep || undefined,
          viabilizador: linha.viabilizador || undefined,
          contato: linha.contato || undefined,
          linkBook: linha.linkBook || undefined,
        })),
      );
      if (result.erros.length) {
        toast.error(
          `${result.criados} construtora(s) importada(s). ${result.erros.length} linha(s) com erro.`,
        );
      } else {
        toast.success(`${result.criados} construtora(s) importada(s).`);
      }
      onImported();
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Não foi possível importar a planilha.",
      );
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
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="flex-row items-start gap-3 space-y-0 border-b px-6 py-5 text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#079ed4] text-white">
            <Upload className="size-5" />
          </span>
          <div>
            <DialogTitle>Importar construtoras</DialogTitle>
            <DialogDescription className="mt-1">
              Use o padrão abaixo para o arquivo ser lido corretamente. Excel
              (.xlsx) ou CSV. O nome é obrigatório e não pode repetir.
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
                    {CONSTRUTORA_IO_COLUMNS.map((coluna) => (
                      <th key={coluna} className="px-3 py-2 font-medium">
                        {coluna}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="px-3 py-2.5">Construtora Exemplo</td>
                    <td className="px-3 py-2.5">CCA Norte</td>
                    <td className="px-3 py-2.5">(81) 99999-9999</td>
                    <td className="px-3 py-2.5">contato@exemplo.com</td>
                    <td className="px-3 py-2.5">Rua das Flores, Recife-PE</td>
                    <td className="px-3 py-2.5">50000-000</td>
                    <td className="px-3 py-2.5">Maria Silva</td>
                    <td className="px-3 py-2.5">(81) 98888-8888</td>
                    <td className="px-3 py-2.5">https://drive.google.com/...</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <ul className="space-y-3 rounded-2xl border px-4 py-3 text-muted-foreground">
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
              <span>
                Só o nome é obrigatório. Ele precisa ser único na imobiliária e
                na planilha.
              </span>
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-[#079ed4]" />
              <span>
                Se o endereço vier vazio e o CEP estiver preenchido, o sistema
                tenta completar o endereço pelo CEP.
              </span>
            </li>
          </ul>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="hidden"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start rounded-2xl"
            onClick={() => inputRef.current?.click()}
          >
            <FileSpreadsheet className="size-4" />
            {arquivo || "Escolher planilha"}
          </Button>
          {linhasValidadas.length ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {validas.length} de {linhasValidadas.length} linha(s) pronta(s)
                para importar.
              </p>
              <div className="max-h-48 overflow-auto rounded-2xl border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-muted/60 text-left">
                      <th className="px-3 py-2 font-medium">Linha</th>
                      <th className="px-3 py-2 font-medium">Nome</th>
                      <th className="px-3 py-2 font-medium">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linhasValidadas.map((linha) => (
                      <tr key={`${linha.linha}-${linha.nome}`} className="border-t">
                        <td className="px-3 py-2">{linha.linha}</td>
                        <td className="px-3 py-2">{linha.nome || "—"}</td>
                        <td className="px-3 py-2">
                          {linha.error ? (
                            <span className="text-destructive">{linha.error}</span>
                          ) : (
                            "Pronta"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={baixarModeloConstrutoras}
          >
            <FileSpreadsheet className="size-4" />
            Baixar modelo Excel
          </Button>
          <Button
            type="button"
            className="rounded-full"
            disabled={busy || !validas.length}
            onClick={() => void importar()}
          >
            {busy ? "Importando..." : `Importar ${validas.length || ""}`.trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
