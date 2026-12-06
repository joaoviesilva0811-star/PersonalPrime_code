// Utilitários compartilhados das Edge Functions (Deno).
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Cliente com privilégio total (service role) — use só no servidor. */
export const admin = (): SupabaseClient =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

/** Identifica o usuário a partir do JWT da requisição. */
export async function usuario(req: Request) {
  const auth = req.headers.get('Authorization');
  if (!auth) return null;
  const c = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data } = await c.auth.getUser();
  return data.user;
}

export const MP = 'https://api.mercadopago.com';
export const mpHeaders = (extra: Record<string, string> = {}) => ({
  Authorization: `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}`,
  'Content-Type': 'application/json',
  ...extra,
});

// ── regras de reembolso (espelham lib/rules.ts do app) ──
export function reembolsoAluno(valor: number, inicio: Date, agora = new Date()) {
  const horas = (inicio.getTime() - agora.getTime()) / 3_600_000;
  return Math.round(valor * (horas >= 2 ? 1 : 0.5) * 100) / 100; // RN05/RN06
}
