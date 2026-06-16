import * as admin from 'firebase-admin';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { criarPix, processarCartao, consultarPagamento } from './mp/pagamento';

admin.initializeApp();
const db = admin.firestore();

// ── PIX ──────────────────────────────────────────────────────────────────────
export const criarPagamentoPix = onCall(async (request) => {
  const { orderId, valor, descricao, payerEmail } = request.data as {
    orderId: string;
    valor: number;
    descricao: string;
    payerEmail: string;
  };

  if (!orderId || !valor || !payerEmail) {
    throw new HttpsError('invalid-argument', 'Parâmetros inválidos');
  }

  try {
    const result = await criarPix({
      orderId,
      valor,
      descricao: descricao || 'Maze Burger',
      payerEmail,
    });

    await db.collection('orders').doc(orderId).update({
      mpPaymentId: result.paymentId,
      paymentStatus: 'pending',
    });

    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao gerar PIX';
    throw new HttpsError('internal', msg);
  }
});

// ── CARTÃO ───────────────────────────────────────────────────────────────────
export const criarPagamentoCartao = onCall(async (request) => {
  const {
    valor, descricao, token, paymentMethodId,
    installments, issuerId, payerEmail, orderId,
  } = request.data as {
    valor: number;
    descricao: string;
    token: string;
    paymentMethodId: string;
    installments: number;
    issuerId: string;
    payerEmail: string;
    orderId?: string;
  };

  if (!token || !valor || !payerEmail) {
    throw new HttpsError('invalid-argument', 'Parâmetros inválidos');
  }

  try {
    const result = await processarCartao({
      valor,
      descricao: descricao || 'Maze Burger',
      token,
      paymentMethodId,
      installments: installments || 1,
      issuerId: issuerId || '',
      payerEmail,
      orderId,
    });

    const paymentStatus =
      result.status === 'approved' ? 'paid' :
      result.status === 'rejected' ? 'cancelled' : 'pending';

    if (orderId) {
      await db.collection('orders').doc(orderId).update({
        mpPaymentId: result.paymentId,
        paymentStatus,
      });
    }

    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao processar cartão';
    throw new HttpsError('internal', msg);
  }
});

// ── WEBHOOK ──────────────────────────────────────────────────────────────────
export const webhookMercadoPago = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const { type, data } = req.body as { type: string; data: { id: string } };

  if (type === 'payment' && data?.id) {
    try {
      const paymentId = String(data.id);
      const { status } = await consultarPagamento(paymentId);

      const snap = await db.collection('orders')
        .where('mpPaymentId', '==', paymentId)
        .limit(1)
        .get();

      if (!snap.empty) {
        const paymentStatus =
          status === 'approved' ? 'paid' :
          (status === 'rejected' || status === 'cancelled') ? 'cancelled' : 'pending';
        await snap.docs[0].ref.update({ paymentStatus });
      }
    } catch (err) {
      console.error('Webhook error:', err);
    }
  }

  res.status(200).send('OK');
});
