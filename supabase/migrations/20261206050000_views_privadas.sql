-- Views de leitura saem do schema exposto pela API e passam a ser servidas por
-- funções com escopo explícito. Evita "security definer view" exposta e
-- permite revogar EXECUTE de funções auxiliares.

create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;

alter view public.public_personal_trainers set schema interno;
alter view public.agendamentos_detalhe set schema interno;
alter view public.avaliacoes_detalhe set schema interno;
revoke all on all tables in schema interno from public, anon, authenticated;

-- Catálogo: só personais com CREF validado e contrato aceito.
create or replace function public.personais_publicos()
returns table (id uuid, profile_id uuid, nome text, avatar_url text, cref text, especialidades text[],
  preco_hora numeric, bio text, galeria_urls text[], disponivel boolean, mensagem_disponibilidade text,
  latitude numeric, longitude numeric, bairro text, sinal_verde_ativo boolean, sinal_verde_local text,
  sinal_verde_ate timestamptz, rating numeric, total_avaliacoes integer)
language sql stable security definer set search_path = '' as $$
  select * from interno.public_personal_trainers;
$$;

-- Agendamentos em que o usuário é aluno ou personal (o filtro por auth.uid() está na view).
create or replace function public.meus_agendamentos()
returns table (id uuid, aluno_id uuid, personal_id uuid, inicio timestamptz, fim timestamptz, valor numeric,
  participantes integer, status text, local_tipo text, local_nome text, ponto_latitude numeric,
  ponto_longitude numeric, checkin_aluno_em timestamptz, checkin_personal_em timestamptz, avaliado boolean,
  reembolso numeric, expira_em timestamptz, created_at timestamptz, aluno_nome text, personal_nome text,
  personal_avatar text)
language sql stable security definer set search_path = '' as $$
  select * from interno.agendamentos_detalhe where auth.uid() is not null;
$$;

-- Avaliações de um personal, com o nome do aluno abreviado (sem id do aluno).
create or replace function public.avaliacoes_do_personal(p_personal uuid)
returns table (id uuid, personal_id uuid, agendamento_id uuid, nota integer, comentario text,
  created_at timestamptz, aluno_nome text)
language sql stable security definer set search_path = '' as $$
  select id, personal_id, agendamento_id, nota, comentario, created_at, aluno_nome
    from interno.avaliacoes_detalhe where personal_id = p_personal and auth.uid() is not null;
$$;

revoke all on function public.personais_publicos(), public.meus_agendamentos(), public.avaliacoes_do_personal(uuid) from public, anon;
grant execute on function public.personais_publicos(), public.meus_agendamentos(), public.avaliacoes_do_personal(uuid) to authenticated;

-- Funções auxiliares não precisam ser chamadas pela API.
revoke all on function public.contrato_aceito(uuid, text) from public, anon, authenticated;
revoke all on function public.exigir_contrato_agendamento() from public, anon, authenticated;
revoke all on function public.registrar_consentimento(text, text) from public, anon, authenticated;
-- Link de acompanhamento é servido pela Edge Function "acompanhar" (service role).
revoke all on function public.ver_compartilhamento(text) from public, anon, authenticated;
grant execute on function public.ver_compartilhamento(text) to service_role;
