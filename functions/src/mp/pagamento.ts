import { MercadoPagoConfig, Payment } from 'mercadopago';

function getClient(): MercadoPagoConfig {
  const token = process.env['MP_ACCESS_TOKEN'];
  if (!token) throw new Error('MP_ACCESS_TOKEN not set');
  return new MercadoPagoConfig({ accessToken: token });
}

export interface PixResult {
  paymentId: string;
  qrCodeBase64: string;
  qrCode: string;
  status: string;
}

export interface CartaoResult {
  paymentId: string;
  status: string;
  statusDetail: string;
}

export async function criarPix(params: {
  valor: number;
  descricao: string;
  payerEmail: string;
  orderId: string;
}): Promise<PixResult> {
  const payment = new Payment(getClient());
  const resp = await payment.create({
    body: {
      transaction_amount: params.valor,
      description: params.descricao,
      payment_method_id: 'pix',
      payer: { email: params.payerEmail },
      external_reference: params.orderId,
    },
  });

  const txData = resp.point_of_interaction?.transaction_data;
  return {
    paymentId: String(resp.id),
    qrCodeBase64: txData?.qr_code_base64 ?? '',
    qrCode: txData?.qr_code ?? '',
    status: resp.status ?? 'pending',
  };
}

export async function processarCartao(params: {
  valor: number;
  descricao: string;
  token: string;
  paymentMethodId: string;
  installments: number;
  issuerId: string;
  payerEmail: string;
  orderId?: string;
}): Promise<CartaoResult> {
  const payment = new Payment(getClient());
  const body: Record<string, unknown> = {
    transaction_amount: params.valor,
    description: params.descricao,
    token: params.token,
    payment_method_id: params.paymentMethodId,
    installments: params.installments || 1,
    payer: { email: params.payerEmail },
  };
  if (params.issuerId) body['issuer_id'] = Number(params.issuerId);
  if (params.orderId) body['external_reference'] = params.orderId;

  const resp = await payment.create({ body });
  return {
    paymentId: String(resp.id),
    status: resp.status ?? 'pending',
    statusDetail: resp.status_detail ?? '',
  };
}

export async function consultarPagamento(paymentId: string): Promise<{ status: string }> {
  const payment = new Payment(getClient());
  const resp = await payment.get({ id: Number(paymentId) });
  return { status: resp.status ?? 'unknown' };
}
