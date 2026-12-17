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

/** Com link, cita a URL. Sem link, lista o nome para anexar no Gmail. */
export function textoLinksDocumentos(documentos: DocumentoLinkFuturo[] = []) {
  const comNome = documentos.filter((doc) => doc.nome.trim());
  if (comNome.length === 0) return "";
  const comLink = comNome.filter((doc) => doc.url?.trim());
  if (comLink.length > 0) {
    return [
      "Documentos:",
      ...comLink.map((doc) => `${doc.nome.trim()}: ${doc.url!.trim()}`),
    ].join("\n");
  }
  return [
    "Documentos para anexar:",
    ...comNome.map((doc) => `- ${doc.nome.trim()}`),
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

/** Destinatário vazio: o corretor preenche no Gmail. */
export function gmailComposeUrl(assunto: string, corpo: string) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    su: assunto,
    body: corpo,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function abrirGmail(assunto: string, corpo: string) {
  window.open(gmailComposeUrl(assunto, corpo), "_blank", "noopener,noreferrer");
}
