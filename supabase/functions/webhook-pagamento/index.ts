// Aviso do Mercado Pago. Nunca confia no corpo: consulta o pagamento na API e só então confirma no banco.
// Respostas 2xx encerram o aviso; erros passageiros devolvem 5xx para o Mercado Pago tentar de novo.
import { admin, json, mp, mpConfigurado, processarReembolsos, UUID } from '../_shared/common.ts';

/** Confere a assinatura x-signature quando MP_WEBHOOK_SECRET está configurado. */
async function assinaturaValida(req: Request, dataId: string) {
  const segredo = Deno.env.get('MP_WEBHOOK_SECRET');
  if (!segredo) return true; // sem segredo vale a consulta direta à API, feita logo abaixo
  const partes = Object.fromEntries((req.headers.get('x-signature') ?? '').split(',').map((p) => {
    const [k, ...v] = p.trim().split('=');
    return [k, v.join('=')];
  }));
  if (!partes.ts || !partes.v1) return false;
  const reqId = req.headers.get('x-request-id');
  const manifesto = `id:${dataId.toLowerCase()};${reqId ? `request-id:${reqId};` : ''}ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(manifesto)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
  let dif = hex.length ^ partes.v1.length;
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ (partes.v1.charCodeAt(i) || 0);
  return dif === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: true });
  try {
    const url = new URL(req.url);
    const corpo = await req.json().catch(() => ({}));
    const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? corpo?.type ?? corpo?.topic ?? 'payment';
    const id = String(url.searchParams.get('data.id') ?? corpo?.data?.id ?? url.searchParams.get('id') ?? '');
    if (tipo !== 'payment' || !/^\d+$/.test(id)) return json({ ok: true, ignorado: true }); // teste do painel ou outro tópico
    if (!(await assinaturaValida(req, id))) return json({ erro: 'assinatura inválida' }, 401);
    if (!mpConfigurado()) return json({ erro: 'gateway não configurado' }, 503);

    const r = await mp(`/v1/payments/${id}`);
    if (r.status === 404) return json({ ok: true, desconhecido: true });
    if (!r.ok) return json({ erro: 'consulta ao gateway falhou' }, 502);
    const pay = r.corpo;
    if (pay.status !== 'approved') return json({ ok: true, status: pay.status });

    // a cobrança é achada pelo external_reference (id do pagamento) ou pelo id no gateway
    const db = admin();
    const ref = UUID.test(String(pay.external_reference ?? '')) ? String(pay.external_reference) : null;
    const { data: pg } = ref
      ? await db.from('pagamentos').select('id, gateway_id').eq('id', ref).maybeSingle()
      : await db.from('pagamentos').select('id, gateway_id').eq('gateway_id', String(pay.id)).maybeSingle();
    if (!pg) { console.error('webhook: cobrança desconhecida', pay.id); return json({ ok: true, desconhecido: true }); }
    if (pg.gateway_id && pg.gateway_id !== String(pay.id)) {
      console.error('webhook: pagamento de outra cobrança', pay.id, pg.id);
      return json({ ok: true, ignorado: true });
    }
    // sem o id do gateway o estorno não teria qual Pix devolver
    if (!pg.gateway_id) await db.from('pagamentos').update({ gateway_id: String(pay.id) }).eq('id', pg.id).is('gateway_id', null);

    const { data: resultado, error } = await db.rpc('confirmar_pagamento', { p_pagamento: pg.id, p_valor_pago: Number(pay.transaction_amount) });
    if (error) {
      console.error('webhook: confirmar_pagamento', pg.id, error.message);
      // valor diferente do cobrado não se resolve tentando de novo: fica no log para o suporte
      return /valor divergente/i.test(error.message) ? json({ ok: false, erro: 'valor divergente' }) : json({ erro: 'falha ao confirmar' }, 500);
    }
    // Pix que chegou depois do prazo volta na hora para quem pagou
    if (resultado === 'devolvido') await processarReembolsos(db, null, 10).catch((e) => console.error('webhook: estorno', e.message));
    return json({ ok: true, resultado });
  } catch (e) {
    console.error('webhook', (e as Error).message);
    return json({ erro: 'falha ao processar o aviso' }, 500);
  }
});
