// Cria a cobrança Pix (Mercado Pago). O VALOR vem do banco, nunca do cliente.
import { admin, cors, json, MP, mpHeaders, usuario } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await usuario(req);
    if (!u) return json({ error: 'não autenticado' }, 401);
    const { agendamentoId } = await req.json();
    const db = admin();

    const { data: ag } = await db.from('agendamentos').select('*').eq('id', agendamentoId).eq('aluno_id', u.id).maybeSingle();
    if (!ag) return json({ error: 'agendamento não encontrado' }, 404);
    if (ag.status !== 'pendente_pagamento') return json({ error: 'agendamento não está pendente' }, 409);
    if (new Date(ag.expira_em).getTime() <= Date.now()) return json({ error: 'reserva expirada' }, 410);

    // idempotente: reaproveita cobrança existente
    const { data: existente } = await db.from('pagamentos').select('*').eq('agendamento_id', ag.id).maybeSingle();
    if (existente?.codigo_pix) return json({ codigoPix: existente.codigo_pix, expiraEm: ag.expira_em });

    if (!Deno.env.get('MP_ACCESS_TOKEN')) return json({ error: 'gateway de pagamento não configurado' }, 503);

    const r = await fetch(`${MP}/v1/payments`, {
      method: 'POST',
      headers: mpHeaders({ 'X-Idempotency-Key': `pp-${ag.id}` }),
      body: JSON.stringify({
        transaction_amount: Number(ag.valor),
        description: `Personal Prime — treino ${ag.id.slice(0, 8)}`,
        payment_method_id: 'pix',
        date_of_expiration: new Date(ag.expira_em).toISOString(),
        external_reference: ag.id,
        notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/webhook-pagamento`,
        payer: { email: u.email },
      }),
    });
    const pay = await r.json();
    if (!r.ok) return json({ error: 'falha no gateway', detalhe: pay?.message }, 502);

    const td = pay.point_of_interaction?.transaction_data;
    await db.from('pagamentos').upsert({
      agendamento_id: ag.id, valor: ag.valor, status: 'pendente', codigo_pix: td.qr_code, gateway_id: String(pay.id),
    }, { onConflict: 'agendamento_id' });

    return json({ codigoPix: td.qr_code, qrCodeBase64: td.qr_code_base64, expiraEm: ag.expira_em });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
