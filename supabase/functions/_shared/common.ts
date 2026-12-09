// Utilitários compartilhados das Edge Functions (Deno).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Erro que o app mostra como está (lib/api.ts lê o campo `erro`). */
export const falha = (erro: string, status = 400) => json({ erro }, status);

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const URL_SB = Deno.env.get('SUPABASE_URL') ?? '';
const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const semSessao = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente com privilégio total (service role). Só no servidor. */
export const admin = (): SupabaseClient => createClient(URL_SB, SERVICE, semSessao);

/** Cliente que age como quem fez a requisição: as funções do banco enxergam auth.uid(). */
export function comoUsuario(req: Request): SupabaseClient | null {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return createClient(URL_SB, ANON, { ...semSessao, global: { headers: { Authorization: auth } } });
}

/** As funções do banco levantam (P0001) textos prontos para o app; o resto vira a mensagem padrão. */
export const mensagem = (e: { code?: string; message?: string } | null, padrao: string) =>
  e?.code === 'P0001' && e.message ? e.message : padrao;

// ───────────────────────── Mercado Pago ─────────────────────────
export const mpConfigurado = () => !!Deno.env.get('MP_ACCESS_TOKEN');

// deno-lint-ignore no-explicit-any
export async function mp(caminho: string, op: { metodo?: string; corpo?: unknown; idempotencia?: string } = {}): Promise<{ ok: boolean; status: number; corpo: any }> {
  const r = await fetch(`https://api.mercadopago.com${caminho}`, {
    method: op.metodo ?? 'GET',
    headers: {
      Authorization: `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}`,
      'Content-Type': 'application/json',
      ...(op.idempotencia ? { 'X-Idempotency-Key': op.idempotencia } : {}),
    },
    body: op.corpo === undefined ? undefined : JSON.stringify(op.corpo),
    signal: AbortSignal.timeout(15_000),
  });
  return { ok: r.ok, status: r.status, corpo: await r.json().catch(() => ({})) };
}

/** Data no formato do Mercado Pago, no horário de Brasília: 2026-12-09T15:30:00.000-03:00. */
export const dataMP = (d: Date) => new Date(d.getTime() - 3 * 3_600_000).toISOString().replace('Z', '-03:00');

/**
 * Estorna no Mercado Pago os reembolsos da fila (public.reembolsos). O banco entrega cada item a uma
 * única execução (reivindicar_reembolsos) e cada estorno leva a sua chave de idempotência: repetir a
 * chamada nunca devolve duas vezes. Falhas voltam para a fila com espera crescente.
 */
export async function processarReembolsos(db: SupabaseClient, agendamentoId: string | null = null, limite = 20) {
  if (!mpConfigurado()) return { estornados: 0, falhas: 0, aviso: 'gateway não configurado' };
  const { data, error } = await db.rpc('reivindicar_reembolsos', { p_limite: limite, p_agendamento: agendamentoId });
  if (error) throw new Error(`reivindicar_reembolsos: ${error.message}`);
  let estornados = 0, falhas = 0;
  for (const r of (data ?? []) as { id: string; valor: number; gateway_id: string | null }[]) {
    try {
      if (!r.gateway_id) throw new Error('pagamento sem cobrança no gateway');
      const res = await mp(`/v1/payments/${r.gateway_id}/refunds`, {
        metodo: 'POST', corpo: { amount: Number(r.valor) }, idempotencia: `rf-${r.id}`,
      });
      if (!res.ok) throw new Error(`gateway ${res.status}: ${res.corpo?.message ?? 'estorno recusado'}`);
      const { error: e } = await db.rpc('concluir_reembolso', { p_id: r.id, p_ok: true, p_gateway_refund_id: String(res.corpo?.id ?? '') });
      if (e) throw new Error(`concluir_reembolso: ${e.message}`);
      estornados++;
    } catch (e) {
      falhas++;
      console.error('reembolso', r.id, (e as Error).message);
      await db.rpc('concluir_reembolso', { p_id: r.id, p_ok: false, p_erro: (e as Error).message });
    }
  }
  return { estornados, falhas };
}
