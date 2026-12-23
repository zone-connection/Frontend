import * as XLSX from "xlsx";
import { construtoraCcas, type Construtora } from "@/lib/construtoras-api";
import { formatPhone, isValidPhone } from "@/lib/phone";
import { formatCep } from "@/lib/utils";

export const CONSTRUTORA_IO_COLUMNS = [
  "Nome",
  "CCA",
  "Telefone",
  "E-mail",
  "Endereço",
  "CEP",
  "Viabilizador",
  "Contato",
  "Link do book",
] as const;

export type LinhaConstrutoraPlanilha = {
  linha: number;
  nome: string;
  cca: string;
  telefone: string;
  email: string;
  endereco: string;
  cep: string;
  viabilizador: string;
  contato: string;
  linkBook: string;
  error?: string;
};

function norm(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function cell(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  return String(value ?? "").trim();
}

function nomeKey(nome: string) {
  return nome.trim().toLocaleLowerCase("pt-BR");
}

function cepDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function validarLinhaConstrutora(
  linha: LinhaConstrutoraPlanilha,
  opts: {
    nomesExistentes: Set<string>;
    nomesPlanilha: Set<string>;
    ccas: string[];
  },
): string | undefined {
  if (linha.nome.trim().length < 2) {
    return "Informe o nome da construtora.";
  }
  const chave = nomeKey(linha.nome);
  if (opts.nomesPlanilha.has(chave)) {
    return `O nome "${linha.nome}" está repetido na planilha.`;
  }
  if (opts.nomesExistentes.has(chave)) {
    return `Já existe uma construtora chamada "${linha.nome}".`;
  }
  if (linha.telefone && !isValidPhone(linha.telefone)) {
    return "Telefone inválido. Use DDD e o número.";
  }
  if (linha.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(linha.email)) {
    return "E-mail inválido.";
  }
  if (linha.contato && !isValidPhone(linha.contato)) {
    return "Contato do viabilizador inválido. Use DDD e o número.";
  }
  if (linha.cep && cepDigits(linha.cep).length !== 8) {
    return "CEP inválido. Use 8 dígitos.";
  }
  if (linha.cca) {
    const pedidos = linha.cca
      .split(/[;,]/)
      .map((item) => item.trim())
      .filter(Boolean);
    for (const pedido of pedidos) {
      const found = opts.ccas.some(
        (item) =>
          item.toLocaleLowerCase("pt-BR") === pedido.toLocaleLowerCase("pt-BR"),
      );
      if (!found) {
        return `CCA "${pedido}" não encontrado. Cadastre o CCA em Configurações.`;
      }
    }
  }
  if (linha.linkBook && !/^https:\/\//i.test(linha.linkBook)) {
    return "O link do book deve ser uma URL https válida.";
  }
  return undefined;
}

export function baixarModeloConstrutoras() {
  const sheet = XLSX.utils.aoa_to_sheet([
    [...CONSTRUTORA_IO_COLUMNS],
    [
      "Construtora Exemplo",
      "CCA Norte; CCA Sul",
      "(81) 99999-9999",
      "contato@exemplo.com",
      "Rua das Flores, Recife-PE",
      "50000-000",
      "Maria Silva",
      "(81) 98888-8888",
      "https://drive.google.com/drive/folders/exemplo",
    ],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Construtoras");
  XLSX.writeFile(book, "modelo-importacao-construtoras.xlsx");
}

export function exportarConstrutoras(items: Construtora[]) {
  const rows = items.map((item) => [
    item.nome || "",
    construtoraCcas(item).join("; "),
    item.contato ? formatPhone(item.contato) : "",
    item.email || "",
    item.endereco || "",
    item.cep ? formatCep(item.cep) : "",
    item.viabilizadorNome || "",
    item.viabilizadorContato ? formatPhone(item.viabilizadorContato) : "",
    item.driveFolderUrl || "",
  ]);
  const sheet = XLSX.utils.aoa_to_sheet([[...CONSTRUTORA_IO_COLUMNS], ...rows]);
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const current = sheet[addr];
      if (!current) continue;
      sheet[addr] = { t: "s", v: String(current.v ?? "") };
    }
  }
  sheet["!cols"] = CONSTRUTORA_IO_COLUMNS.map((header, index) => {
    const maxLen = Math.max(
      header.length,
      ...rows.map((row) => String(row[index] ?? "").length),
      10,
    );
    return { wch: Math.min(maxLen + 2, 48) };
  });
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Construtoras");
  XLSX.writeFile(
    book,
    `construtoras-${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
}

export async function lerPlanilhaConstrutoras(
  file: File,
): Promise<LinhaConstrutoraPlanilha[]> {
  const data = await file.arrayBuffer();
  const book = XLSX.read(data, { type: "array" });
  const sheet = book.Sheets[book.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
  return rows
    .map((row, index) => {
      const by = new Map<string, unknown>();
      for (const [key, value] of Object.entries(row)) by.set(norm(key), value);
      const telefone = cell(
        by.get("telefone") ?? by.get("telefone da construtora") ?? "",
      );
      const email = cell(
        by.get("e-mail") ?? by.get("email") ?? by.get("e mail") ?? "",
      );
      const contato = cell(
        by.get("contato") ??
          by.get("contato do viabilizador") ??
          by.get("telefone do viabilizador") ??
          "",
      );
      const cepRaw = cell(by.get("cep") ?? "");
      return {
        linha: index + 2,
        nome: cell(by.get("nome") ?? by.get("construtora") ?? ""),
        cca: cell(by.get("cca") ?? ""),
        telefone: telefone ? formatPhone(telefone) : "",
        email,
        endereco: cell(by.get("endereco") ?? ""),
        cep: cepRaw
          ? formatCep(
              cepRaw.replace(/\D/g, "").length === 7
                ? cepRaw.replace(/\D/g, "").padStart(8, "0")
                : cepRaw,
            )
          : "",
        viabilizador: cell(
          by.get("viabilizador") ?? by.get("nome do viabilizador") ?? "",
        ),
        contato: contato ? formatPhone(contato) : "",
        linkBook: cell(
          by.get("link do book") ??
            by.get("book") ??
            by.get("link") ??
            by.get("drive") ??
            "",
        ),
      };
    })
    .filter(
      (row) =>
        row.nome ||
        row.cca ||
        row.telefone ||
        row.email ||
        row.endereco ||
        row.cep ||
        row.viabilizador ||
        row.contato ||
        row.linkBook,
    );
}
