// Link público de acompanhamento (RN13): o contato de confiança abre o link e é
// levado ao mapa com a última posição do treino. Válido por 4 horas, sem login.
// Implantar com verify_jwt = false. Lê com service role, nunca expõe outros dados.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const texto = (msg: string, status: number) =>
  new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method !== 'GET') return texto('Método não permitido.', 405);
  const token = new URL(req.url).searchParams.get('t') ?? '';
  if (!/^[a-f0-9]{32}$/.test(token)) return texto('Link de acompanhamento inválido.', 400);

  const { data, error } = await admin()
    .from('compartilhamentos')
    .select('ultima_lat, ultima_lng, expira_em, agendamentos(ponto_latitude, ponto_longitude)')
    .eq('token', token)
    .gt('expira_em', new Date().toISOString())
    .maybeSingle();

  if (error) return texto('Não foi possível abrir o acompanhamento agora. Tente de novo em instantes.', 503);
  if (!data) return texto('Este link de acompanhamento expirou ou não existe. Links do Personal Prime valem por 4 horas.', 410);

  const ag = (Array.isArray(data.agendamentos) ? data.agendamentos[0] : data.agendamentos) as { ponto_latitude: number; ponto_longitude: number } | null;
  const lat = data.ultima_lat ?? ag?.ponto_latitude;
  const lng = data.ultima_lng ?? ag?.ponto_longitude;
  if (lat == null || lng == null) return texto('A posição ainda não foi publicada. Abra o link de novo em alguns minutos.', 404);

  const destino = `https://www.google.com/maps/search/?api=1&query=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
  return new Response(null, { status: 302, headers: { Location: destino, 'Cache-Control': 'no-store' } });
});
