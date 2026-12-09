// Compatibilidade com versões antigas do app. O cancelamento é a função cancelar_agendamento do banco,
// que aplica as faixas por parte (100%, 50% ou 0%) e põe os estornos na fila; aqui só repassamos a
// chamada como o próprio usuário e adiantamos o estorno.
import { admin, comoUsuario, cors, falha, json, mensagem, processarReembolsos, UUID } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return falha('Método não permitido.', 405);
  const sb = comoUsuario(req);
  if (!sb) return falha('Entre na sua conta.', 401);
  try {
    const corpo = await req.json().catch(() => ({}));
    const agendamentoId = String(corpo?.agendamentoId ?? '');
    if (!UUID.test(agendamentoId)) return falha('Treino não encontrado.', 404);
    const motivo = typeof corpo?.motivo === 'string' ? corpo.motivo.slice(0, 200) : null;
    const { data, error } = await sb.rpc('cancelar_agendamento', { p_agendamento: agendamentoId, p_motivo: motivo });
    if (error) return falha(mensagem(error, 'Não foi possível cancelar agora.'), 409);
    await processarReembolsos(admin(), agendamentoId, 10).catch((e) => console.error('cancelar: estorno', e.message));
    return json(data);
  } catch (e) {
    console.error('cancelar-agendamento', (e as Error).message);
    return falha('Não foi possível cancelar agora.', 500);
  }
});
