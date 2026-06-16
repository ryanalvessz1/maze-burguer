// ──────────────────────────────────────────────────────────────────
//  Tipos da API Banco do Brasil — Pix v1
//  Docs: https://developers.bb.com.br/apis/pix
// ──────────────────────────────────────────────────────────────────

export interface BbOAuthToken {
  access_token: string;
  token_type:   string;
  expires_in:   number;  // segundos
}

export interface BbPixCalendario {
  criacao:    string;   // ISO 8601
  expiracao:  number;   // segundos
}

export interface BbPixValor {
  original:  string;    // "10.00"
}

export interface BbCriarCobrancaInput {
  calendario:          { expiracao: number };
  devedor?:            { cpf?: string; cnpj?: string; nome?: string };
  valor:               BbPixValor;
  chave:               string;    // chave PIX do recebedor
  solicitacaoPagador?: string;
  infoAdicionais?:     { nome: string; valor: string }[];
}

export interface BbCobranca {
  txid:       string;
  status:     'ATIVA' | 'CONCLUIDA' | 'REMOVIDA_PELO_USUARIO_RECEBEDOR' | 'REMOVIDA_PELO_PSP';
  calendario: BbPixCalendario;
  valor:      BbPixValor;
  chave:      string;
  location:   string;   // URL do QR Code dinâmico
  pix?:       BbPixPagamento[];
}

export interface BbPixPagamento {
  endToEndId:          string;
  txid:                string;
  valor:               string;
  chave:               string;
  horario:             string;
  pagador?:            { cpf?: string; cnpj?: string; nome?: string };
  infoPagador?:        string;
}

export interface BbWebhookPayload {
  pix: BbPixPagamento[];
}

// ──────────────────────────────────────────────────────────────────
//  Tipos de entrada/saída das Cloud Functions (compartilhados com
//  o Angular via interface contratual)
// ──────────────────────────────────────────────────────────────────

export interface GerarPixInput {
  pedidoId:  string;
  valor:     number;
  descricao: string;
}

export interface GerarPixOutput {
  txid:          string;
  qrcodeBase64:  string;   // PNG base64 (sem prefixo data:image)
  copiaCola:     string;   // código EMV
  expiracao:     number;   // segundos
  valor:         number;
}

export interface VerificarPixInput  { txid: string; }
export interface VerificarPixOutput { pago: boolean; status: string; }
