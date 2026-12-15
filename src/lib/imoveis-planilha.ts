import * as XLSX from "xlsx";

const COLUNAS = [
  "Imóvel",
  "Endereço",
  "Cidade",
  "Tipo",
  "Construtora",
  "Corretor",
] as const;

export type LinhaImovelPlanilha = {
  nome: string;
  endereco: string;
  cidade: string;
  tipo: string;
  construtora: string;
  corretor: string;
};

function norm(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function baixarModeloImoveis() {
  const sheet = XLSX.utils.aoa_to_sheet([
    [...COLUNAS],
    [
      "Residencial Vida",
      "Rua das Flores, 120",
      "Recife",
      "Apartamento",
      "CST01",
      "USR01",
    ],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Imóveis");
  XLSX.writeFile(book, "modelo-importacao-imoveis.xlsx");
}

export async function lerPlanilhaImoveis(
  file: File,
): Promise<LinhaImovelPlanilha[]> {
  const data = await file.arrayBuffer();
  const book = XLSX.read(data, { type: "array" });
  const sheet = book.Sheets[book.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
  return rows
    .map((row) => {
      const by = new Map<string, unknown>();
      for (const [key, value] of Object.entries(row)) by.set(norm(key), value);
      return {
        nome: String(by.get("imovel") ?? by.get("nome") ?? by.get("empreendimento") ?? "").trim(),
        endereco: String(by.get("endereco") ?? "").trim(),
        cidade: String(by.get("cidade") ?? "").trim(),
        tipo: String(by.get("tipo") ?? "").trim(),
        construtora: String(
          by.get("construtora") ?? by.get("identificador da construtora") ?? "",
        )
          .trim()
          .toUpperCase(),
        corretor: String(
          by.get("corretor") ?? by.get("identificador") ?? "",
        )
          .trim()
          .toUpperCase(),
      };
    })
    .filter((row) => row.nome || row.construtora || row.corretor);
}
