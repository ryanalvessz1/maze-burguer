import axios from 'axios';
import * as https from 'https';
import { BbOAuthToken } from './types';

// ──────────────────────────────────────────────────────────────────
//  URLs por ambiente
// ──────────────────────────────────────────────────────────────────
const OAUTH_URLS = {
  sandbox:    'https://oauth.hm.bb.com.br/oauth/token',
  production: 'https://oauth.bb.com.br/oauth/token',
};

// Cache de token por instância da Function (evita request OAuth em cada chamada)
let tokenCache: { value: string; expiresAt: number } | null = null;

/**
 * Retorna um access_token válido do Banco do Brasil.
 * Usa cache na memória enquanto o token não expirar.
 */
export async function getBbAccessToken(): Promise<string> {
  const now = Date.now();

  if (tokenCache && tokenCache.expiresAt > now + 30_000) {
    return tokenCache.value;
  }

  const clientId     = process.env.BB_CLIENT_ID     ?? '';
  const clientSecret = process.env.BB_CLIENT_SECRET ?? '';
  const env          = (process.env.BB_ENVIRONMENT ?? 'sandbox') as 'sandbox' | 'production';
  const tokenUrl     = OAUTH_URLS[env];

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const agent = buildHttpsAgent();

  const response = await axios.post<BbOAuthToken>(
    tokenUrl,
    'grant_type=client_credentials&scope=cobranças.read%20cobranças.write',
    {
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type':  'application/x-www-form-urlencoded',
      },
      httpsAgent: agent,
    }
  );

  const { access_token, expires_in } = response.data;

  tokenCache = {
    value:     access_token,
    expiresAt: now + expires_in * 1000,
  };

  return access_token;
}

/**
 * Constrói um HTTPS Agent com certificado mTLS (produção)
 * ou sem certificado (sandbox).
 */
export function buildHttpsAgent(): https.Agent {
  const certPemB64  = process.env.BB_CERT_PEM_B64  ?? '';
  const certKeyB64  = process.env.BB_CERT_KEY_B64  ?? '';
  const passphrase  = process.env.BB_CERT_PASSPHRASE ?? '';

  if (certPemB64 && certKeyB64) {
    return new https.Agent({
      cert:       Buffer.from(certPemB64, 'base64').toString('utf-8'),
      key:        Buffer.from(certKeyB64, 'base64').toString('utf-8'),
      passphrase: passphrase || undefined,
    });
  }

  // Sandbox sem certificado
  return new https.Agent({ rejectUnauthorized: true });
}

/** Invalida o cache (útil em testes). */
export function invalidateTokenCache(): void {
  tokenCache = null;
}
