// Cancelamento com reembolso calculado no servidor (RN05–RN08).
import { admin, cors, json, MP, mpHeaders, reembolsoAluno, usuario } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await usuario(req);
    if (!u) return json({ error: 'não autenticado' }, 401);
    const { agendamentoId, motivo } = await req.json();
    const db = admin();

    const { data: ag } = await db.from('agendamentos').select('*, personal_trainers(profile_id)').eq('id', agendamentoId).maybeSingle();
    if (!ag) return json({ error: 'agendamento não encontrado' }, 404);
    const souAluno = ag.aluno_id === u.id;
    const souPersonal = ag.personal_trainers?.profile_id === u.id;
    if (!souAluno && !souPersonal) return json({ error: 'sem permissão' }, 403);
    if (!['pendente_pagamento', 'confirmado'].includes(ag.status)) return json({ error: 'não é possível cancelar neste status' }, 409);

    const inicio = new Date(ag.inicio);
    let novoStatus: 'cancelado_aluno' | 'cancelado_personal' = souAluno ? 'cancelado_aluno' : 'cancelado_personal';
    let reembolso = 0;

    if (ag.status === 'confirmado') {
      if (motivo === 'personal_ausente') {
        // RN08: só o aluno, 15 min após o início e sem check-in do personal
        const ausente = souAluno && !ag.checkin_personal_em && Date.now() - inicio.getTime() > 15 * 60_000;
        if (!ausente) return json({ error: 'ausência do personal não comprovada' }, 409);
        novoStatus = 'cancelado_personal'; reembolso = Number(ag.valor);
      } else {
        reembolso = souAluno ? reembolsoAluno(Number(ag.valor), inicio) : Number(ag.valor); // RN05/06/07
      }
      const { data: pg } = await db.from('pagamentos').select('*').eq('agendamento_id', ag.id).maybeSingle();
      if (pg?.gateway_id && reembolso > 0 && Deno.env.get('MP_ACCESS_TOKEN')) {
        const r = await fetch(`${MP}/v1/payments/${pg.gateway_id}/refunds`, {
          method: 'POST', headers: mpHeaders({ 'X-Idempotency-Key': `rf-${ag.id}` }),
          body: JSON.stringify(reembolso >= Number(ag.valor) ? {} : { amount: reembolso }),
        });
        if (!r.ok) return json({ error: 'falha ao processar reembolso' }, 502);
        await db.from('pagamentos').update({ status: 'reembolsado' }).eq('id', pg.id);
      }
    }

    await db.from('agendamentos').update({ status: novoStatus, reembolso, expira_em: null }).eq('id', ag.id);
    return json({ ok: true, status: novoStatus, reembolso });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
