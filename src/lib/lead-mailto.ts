/**
 * Preparação de e-mail do lead via mailto.
 * Anexos não são suportados pelo protocolo. `url` fica reservada para um
 * link temporário do Cloudflare R2, sem mudar o armazenamento atual.
 */
export type DocumentoLinkFuturo = {
  arquivoId: string;
  nome: string;
  url?: string | null;
};

export type MensagemAnaliseLead = {
  empreendimento: string;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  observacoes: string;
  corretorNome: string;
  corretorTelefone: string;
  documentos?: DocumentoLinkFuturo[];
};

export function assuntoAnaliseLead(
  nome: string,
  cpf: string,
  empreendimento: string,
) {
  return [nome, cpf, empreendimento]
    .map((parte) => parte.trim().toLocaleUpperCase("pt-BR"))
    .filter(Boolean)
    .join(" | ");
}

/** Só entra no corpo quando houver URL. Sem link, o arquivo não é citado. */
export function textoLinksDocumentos(documentos: DocumentoLinkFuturo[] = []) {
  const comLink = documentos.filter(
    (doc) => doc.url?.trim() && doc.nome.trim(),
  );
  if (comLink.length === 0) return "";
  return [
    "Documentos:",
    ...comLink.map((doc) => `${doc.nome.trim()}: ${doc.url!.trim()}`),
  ].join("\n");
}

export function corpoAnaliseLead(dados: MensagemAnaliseLead) {
  const empreendimento = dados.empreendimento.trim() || "—";
  const linhas = [
    "Bom dia!",
    "",
    `Segue para análise do cliente no empreendimento ${empreendimento}.`,
    "",
    `Cliente: ${dados.nome.trim()}`,
    "",
    `CPF: ${dados.cpf.trim()}`,
    "",
    `Telefone: ${dados.telefone.trim()}`,
    "",
    `E-mail: ${dados.email.trim()}`,
  ];
  const observacoes = dados.observacoes.trim();
  if (observacoes) {
    linhas.push("", "Observações:", observacoes);
  }
  const links = textoLinksDocumentos(dados.documentos);
  if (links) linhas.push("", links);
  linhas.push(
    "",
    "Atenciosamente,",
    "",
    dados.corretorNome.trim(),
    `Telefone: ${dados.corretorTelefone.trim()}`,
  );
  return linhas.join("\n");
}

/** Destinatário vazio: o corretor preenche no aplicativo de e-mail. */
export function mailtoAnaliseLead(assunto: string, corpo: string) {
  return `mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}

export function abrirAplicativoEmail(assunto: string, corpo: string) {
  const link = document.createElement("a");
  link.href = mailtoAnaliseLead(assunto, corpo);
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}
