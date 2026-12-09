// Gera o Pix de quem está pagando: a reserva, a própria parte da turma, as vagas em aberto ou o ajuste
// para reduzir a turma. O valor sai do banco (preparar_pagamento, com os créditos já descontados),
// nunca do app. Chamar de novo devolve o mesmo Pix enquanto ele valer.
import { admin, comoUsuario, cors, dataMP, falha, json, mensagem, mp, mpConfigurado, UUID } from '../_shared/common.ts';

const FINALIDADES = new Set(['cobrir', 'reduzir']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return falha('Método não permitido.', 405);
  const sb = comoUsuario(req);
  if (!sb) return falha('Entre na sua conta.', 401);
  try {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return falha('Entre na sua conta.', 401);
    const corpo = await req.json().catch(() => ({}));
    const agendamentoId = String(corpo?.agendamentoId ?? '');
    const finalidade = FINALIDADES.has(corpo?.finalidade) ? corpo.finalidade : null;
    if (!UUID.test(agendamentoId)) return falha('Treino não encontrado.', 404);

    // 1) o banco monta (ou reaproveita) a cobrança de quem chamou
    const { data: pg, error } = await sb.rpc('preparar_pagamento', { p_agendamento: agendamentoId, p_finalidade: finalidade });
    if (error) return falha(mensagem(error, 'Não foi possível preparar o pagamento.'), 409);
    if (pg.pago || Number(pg.valor_pix) <= 0) return json(pg);   // o crédito cobriu tudo
    if (pg.codigo_pix) return json(pg);                             // Pix já gerado: o mesmo QR Code

    if (!mpConfigurado()) return falha('O Pix está indisponível agora. Tente de novo em alguns minutos.', 503);
    if (!user.email) return falha('Cadastre um e-mail na sua conta para pagar com Pix.', 409);

    // 2) no gateway o Pix vale ao menos 30 min (mínimo do Mercado Pago). Um Pix pago depois do prazo
    //    da reserva volta inteiro para quem pagou (confirmar_pagamento cuida disso).
    const expira = new Date(Math.max(new Date(pg.expira_em).getTime(), Date.now() + 31 * 60_000));
    const r = await mp('/v1/payments', {
      metodo: 'POST',
      idempotencia: `pp-${pg.pagamento_id}`,
      corpo: {
        transaction_amount: Number(pg.valor_pix),
        description: 'Personal Prime · treino',
        payment_method_id: 'pix',
        date_of_expiration: dataMP(expira),
        external_reference: pg.pagamento_id,
        notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/webhook-pagamento`,
        payer: { email: user.email },
        metadata: { agendamento_id: agendamentoId, finalidade: pg.finalidade },
      },
    });
    const td = r.corpo?.point_of_interaction?.transaction_data;
    if (!r.ok || !td?.qr_code) {
      console.error('criar-cobranca: gateway', r.status, r.corpo?.message);
      return falha('Não foi possível gerar o Pix agora. Tente de novo.', 502);
    }

    // 3) guarda o Pix: quem abrir a tela de novo vê o mesmo QR Code, e o estorno sabe qual cobrança usar
    const { error: e2 } = await admin().from('pagamentos')
      .update({ codigo_pix: td.qr_code, qr_code_base64: td.qr_code_base64 ?? null, gateway_id: String(r.corpo.id) })
      .eq('id', pg.pagamento_id);
    if (e2) console.error('criar-cobranca: salvar', e2.message);
    return json({ ...pg, codigo_pix: td.qr_code, qr_code_base64: td.qr_code_base64 ?? null });
  } catch (e) {
    console.error('criar-cobranca', (e as Error).message);
    return falha('Não foi possível gerar o Pix. Tente novamente.', 500);
  }
});
