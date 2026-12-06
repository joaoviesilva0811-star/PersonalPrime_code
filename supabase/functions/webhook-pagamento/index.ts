// Webhook do gateway. Nunca confia no corpo: consulta o pagamento direto na API do Mercado Pago.
import { admin, json, MP, mpHeaders } from '../_shared/common.ts';

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const body = await req.json().catch(() => ({}));
    const paymentId = body?.data?.id ?? url.searchParams.get('data.id') ?? url.searchParams.get('id');
    if (!paymentId) return json({ ok: true }); // ping/ruído

    if (!Deno.env.get('MP_ACCESS_TOKEN')) return json({ error: 'gateway não configurado' }, 503);

    const r = await fetch(`${MP}/v1/payments/${paymentId}`, { headers: mpHeaders() });
    if (!r.ok) return json({ error: 'pagamento não encontrado no gateway' }, 404);
    const pay = await r.json();
    if (pay.status !== 'approved') return json({ ok: true, status: pay.status });

    const db = admin();
    const { data: pg } = await db.from('pagamentos').select('*').eq('gateway_id', String(pay.id)).maybeSingle();
    if (!pg) return json({ error: 'cobrança desconhecida' }, 404);
    if (Number(pay.transaction_amount) !== Number(pg.valor)) return json({ error: 'valor divergente' }, 409);
    if (pg.status === 'pago') return json({ ok: true }); // idempotente

    await db.from('pagamentos').update({ status: 'pago', pago_em: new Date().toISOString() }).eq('id', pg.id);
    // Realtime notifica o app: agendamentos.status → confirmado (libera o chat — RN10)
    await db.from('agendamentos').update({ status: 'confirmado', expira_em: null })
      .eq('id', pg.agendamento_id).eq('status', 'pendente_pagamento');
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
