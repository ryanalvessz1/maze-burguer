import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface PixGerado {
  txid:        string;
  qrcodeUrl:   string; // URL para imagem do QR code
  copiaCola:   string; // Código EMV para copiar e colar
  expiracao:   number; // segundos
  valor:       number;
}

// ──────────────────────────────────────────────────────────────────
//  API Banco do Brasil – Pix v1
//  Documentação: https://developers.bb.com.br/apis/pix
//  IMPORTANTE: Chamadas à API BB exigem:
//    • OAuth 2.0 (client_credentials)
//    • mTLS com certificado digital
//    • Um backend/proxy server (não pode ser chamada direto do browser)
//  Em produção, use Firebase Functions ou Node.js como proxy.
// ──────────────────────────────────────────────────────────────────
const BB_API_SANDBOX = 'https://api-pix.hm.bb.com.br/pix/v1';
// const BB_API_PROD   = 'https://api-pix.bb.com.br/pix/v1';

// Chave PIX do recebedor (configurar no painel BB)
const CHAVE_PIX   = '11999999999';  // telefone de exemplo
const NOME_LOJA   = 'MAZE BURGER';
const CIDADE_LOJA = 'SAO PAULO';

@Injectable({ providedIn: 'root' })
export class PixService {
  private http = inject(HttpClient);

  /** Gera uma cobrança PIX. Em localhost usa mock; em produção chama o proxy. */
  async gerarPix(valor: number, descricao: string): Promise<PixGerado> {
    const isMock = typeof window !== 'undefined' && window.location.hostname === 'localhost';
    return isMock
      ? this.gerarMock(valor, descricao)
      : this.chamarProxy(valor, descricao);
  }

  /** Verifica se o pagamento foi confirmado (polling). */
  async verificarPagamento(txid: string): Promise<boolean> {
    const isMock = typeof window !== 'undefined' && window.location.hostname === 'localhost';
    if (isMock) return false; // mock: nunca confirma sozinho — usar botão "Simular"
    try {
      const res = await firstValueFrom(
        this.http.get<{ status: string }>(`/api/pix/status/${txid}`)
      );
      return res?.status === 'CONCLUIDA';
    } catch {
      return false;
    }
  }

  // ── MOCK (localhost) ──────────────────────────────────────────────
  private async gerarMock(valor: number, _desc: string): Promise<PixGerado> {
    await new Promise(r => setTimeout(r, 600)); // simula latência
    const txid      = this.txid();
    const copiaCola = this.emv(valor, txid);
    return {
      txid,
      qrcodeUrl: this.gerarQrCodeFake(),
      copiaCola,
      expiracao: 3600,
      valor
    };
  }

  private gerarQrCodeFake(): string {
    const qrSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
        <rect width="200" height="200" fill="white"/>
        <g fill="black">
          <!-- Finder pattern - top left -->
          <rect x="10" y="10" width="40" height="40"/>
          <rect x="15" y="15" width="30" height="30" fill="white"/>
          <rect x="20" y="20" width="20" height="20"/>

          <!-- Finder pattern - top right -->
          <rect x="150" y="10" width="40" height="40"/>
          <rect x="155" y="15" width="30" height="30" fill="white"/>
          <rect x="160" y="20" width="20" height="20"/>

          <!-- Finder pattern - bottom left -->
          <rect x="10" y="150" width="40" height="40"/>
          <rect x="15" y="155" width="30" height="30" fill="white"/>
          <rect x="20" y="160" width="20" height="20"/>

          <!-- Separator lines -->
          <rect x="10" y="55" width="45" height="2"/>
          <rect x="55" y="10" width="2" height="45"/>
          <rect x="145" y="10" width="2" height="45"/>
          <rect x="145" y="55" width="55" height="2"/>
          <rect x="10" y="145" width="45" height="2"/>
          <rect x="55" y="150" width="2" height="50"/>

          <!-- Random data pattern -->
          <rect x="70" y="70" width="8" height="8"/>
          <rect x="85" y="75" width="8" height="8"/>
          <rect x="100" y="65" width="8" height="8"/>
          <rect x="75" y="90" width="8" height="8"/>
          <rect x="95" y="85" width="8" height="8"/>
          <rect x="110" y="90" width="8" height="8"/>
          <rect x="70" y="105" width="8" height="8"/>
          <rect x="90" y="110" width="8" height="8"/>
          <rect x="115" y="100" width="8" height="8"/>
          <rect x="80" y="125" width="8" height="8"/>
          <rect x="105" y="120" width="8" height="8"/>
          <rect x="120" y="115" width="8" height="8"/>
          <rect x="75" y="135" width="8" height="8"/>
          <rect x="100" y="140" width="8" height="8"/>
          <rect x="65" y="75" width="8" height="8"/>
          <rect x="120" y="70" width="8" height="8"/>
        </g>
      </svg>
    `;
    return 'data:image/svg+xml;base64,' + btoa(qrSvg);
  }

  // ── PRODUÇÃO (chama backend proxy) ───────────────────────────────
  private async chamarProxy(valor: number, descricao: string): Promise<PixGerado> {
    // O proxy em /api/pix/cobrar:
    //   1. Obtém token OAuth2 do BB
    //   2. POST https://api-pix.bb.com.br/pix/v1/cobv com certificado mTLS
    //   3. Retorna { txid, qrcodeUrl, copiaCola }
    return firstValueFrom(
      this.http.post<PixGerado>('/api/pix/cobrar', { valor, descricao })
    );
  }

  // ── UTILITÁRIOS ──────────────────────────────────────────────────
  private txid(): string {
    const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from({ length: 26 }, () => c[Math.floor(Math.random() * c.length)]).join('');
  }

  private emv(valor: number, txid: string): string {
    const val  = valor.toFixed(2);
    const chave = CHAVE_PIX.replace(/\D/g, '');
    const pixInfo = `0014br.gov.bcb.pix01${String(chave.length).padStart(2,'0')}${chave}`;
    const payload = `000201` +
      `26${String(pixInfo.length).padStart(2,'0')}${pixInfo}` +
      `52040000` +
      `5303986` +
      `54${String(val.length).padStart(2,'0')}${val}` +
      `5802BR` +
      `59${String(NOME_LOJA.length).padStart(2,'0')}${NOME_LOJA}` +
      `60${String(CIDADE_LOJA.length).padStart(2,'0')}${CIDADE_LOJA}` +
      `62070503${txid.substring(0,3)}` +
      `6304`;
    return payload + this.crc16(payload);
  }

  private crc16(str: string): string {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++)
        crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
    }
    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  }
}
