// Estorna os Pix da fila de reembolsos. Chamada a cada minuto pelo banco (interno.disparar_reembolsos,
// com um x-pp-nonce de uso único) ou pelo app logo depois de um cancelamento, só para aquele treino.
// Implantar com verify_jwt = false: a autenticação é feita aqui.
import { admin, comoUsuario, cors, falha, json, processarReembolsos, UUID } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return falha('Método não permitido.', 405);
  const db = admin();
  try {
    const nonce = req.headers.get('x-pp-nonce');
    if (nonce) {
      const { data: valido } = await db.rpc('usar_nonce', { p_nonce: nonce });
      if (!valido) return falha('Chamada não autorizada.', 401);
      return json(await processarReembolsos(db, null, 20));
    }

    const sb = comoUsuario(req);
    if (!sb) return falha('Entre na sua conta.', 401);
    const corpo = await req.json().catch(() => ({}));
    const agendamentoId = String(corpo?.agendamentoId ?? '');
    if (!UUID.test(agendamentoId)) return falha('Treino não encontrado.', 404);
    const { data: pode, error } = await sb.rpc('pode_ver_agendamento', { ag: agendamentoId });
    if (error || !pode) return falha('Treino não encontrado.', 404);
    return json(await processarReembolsos(db, agendamentoId, 10));
  } catch (e) {
    console.error('processar-reembolsos', (e as Error).message);
    return falha('Não foi possível processar os reembolsos agora.', 500);
  }
});
