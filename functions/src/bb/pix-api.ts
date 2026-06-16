import axios, { AxiosInstance } from 'axios';
import * as QRCode from 'qrcode';
import { getBbAccessToken, buildHttpsAgent } from './oauth';
import { BbCriarCobrancaInput, BbCobranca, GerarPixOutput } from './types';

// ──────────────────────────────────────────────────────────────────
//  URLs base por ambiente
// ──────────────────────────────────────────────────────────────────
const BASE_URLS = {
  sandbox:    'https://api.hm.bb.com.br/pix-bb/v1',
  production: 'https://api.bb.com.br/pix-bb/v1',
};

type Env = 'sandbox' | 'production';

function getEnv(): Env {
  return (process.env.BB_ENVIRONMENT ?? 'sandbox') as Env;
}

function buildClient(token: string): AxiosInstance {
  const env        = getEnv();
  const baseURL    = BASE_URLS[env];
  const devAppKey  = process.env.BB_DEV_APP_KEY ?? '';

  return axios.create({
    baseURL,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type':  'application/json',
    },
    // gw-dev-app-key obrigatório no Sandbox do BB
    params: env === 'sandbox' ? { 'gw-dev-app-key': devAppKey } : {},
    httpsAgent: buildHttpsAgent(),
  });
}

// ──────────────────────────────────────────────────────────────────
//  Gerar cobrança PIX imediata
// ──────────────────────────────────────────────────────────────────
export async function criarCobrancaPix(
  valor:     number,
  descricao: string
): Promise<GerarPixOutput> {
  const token  = await getBbAccessToken();
  const client = buildClient(token);
  const chave  = process.env.BB_PIX_KEY ?? '';

  const payload: BbCriarCobrancaInput = {
    calendario:        { expiracao: 3600 },
    valor:             { original: valor.toFixed(2) },
    chave,
    solicitacaoPagador: descricao,
    infoAdicionais: [
      { nome: 'Estabelecimento', valor: 'Maze Burger' },
    ],
  };

  // POST /cobranças/imediatas  → BB cria a cobrança e retorna txid + location
  const response = await client.post<BbCobranca>('/cobranças/imediatas', payload);
  const cobranca = response.data;

  // Busca o EMV code (copia e cola) via GET /cobranças/imediatas/{txid}
  const detailRes  = await client.get<BbCobranca & { qrcode?: string }>(
    `/cobranças/imediatas/${cobranca.txid}`
  );
  const emvCode = (detailRes.data as any).pixCopiaECola ?? detailRes.data.location ?? '';

  // Gera imagem QR Code a partir do EMV code
  const qrcodeDataUrl  = await QRCode.toDataURL(emvCode, {
    type:   'image/png',
    width:  300,
    margin: 2,
    color:  { dark: '#000000', light: '#ffffff' },
  });
  const qrcodeBase64 = qrcodeDataUrl.replace('data:image/png;base64,', '');

  return {
    txid:         cobranca.txid,
    qrcodeBase64,
    copiaCola:    emvCode,
    expiracao:    cobranca.calendario.expiracao,
    valor,
  };
}

// ──────────────────────────────────────────────────────────────────
//  Verificar status da cobrança
// ──────────────────────────────────────────────────────────────────
export async function verificarCobranca(txid: string): Promise<{ pago: boolean; status: string }> {
  const token  = await getBbAccessToken();
  const client = buildClient(token);

  const res = await client.get<BbCobranca>(`/cobranças/imediatas/${txid}`);
  const { status } = res.data;

  return {
    pago:   status === 'CONCLUIDA',
    status,
  };
}
