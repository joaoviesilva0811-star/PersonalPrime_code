-- Favoritos: o aluno guarda personais para encontrar de novo com um toque.
-- Leitura e escrita só pelas funções abaixo, sempre do próprio usuário.

create table if not exists public.favoritos (
  aluno_id uuid not null references public.profiles(id) on delete cascade,
  personal_id uuid not null references public.personal_trainers(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (aluno_id, personal_id)
);
create index if not exists favoritos_personal_idx on public.favoritos (personal_id);

alter table public.favoritos enable row level security;
revoke all on public.favoritos from public, anon, authenticated;
drop policy if exists favoritos_do_dono on public.favoritos;
create policy favoritos_do_dono on public.favoritos for all to authenticated
  using (aluno_id = (select auth.uid())) with check (aluno_id = (select auth.uid()));

create or replace function public.meus_favoritos() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select f.personal_id from public.favoritos f where f.aluno_id = (select auth.uid()) order by f.criado_em desc;
$$;

-- Marca ou desmarca; devolve true quando o personal passou a ser favorito.
create or replace function public.alternar_favorito(p_personal uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); removido boolean;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  delete from public.favoritos where aluno_id = uid and personal_id = p_personal returning true into removido;
  if removido then return false; end if;
  if not exists (select 1 from public.personal_trainers t where t.id = p_personal) then raise exception 'personal não encontrado'; end if;
  insert into public.favoritos (aluno_id, personal_id) values (uid, p_personal) on conflict do nothing;
  return true;
end $$;

revoke all on function public.meus_favoritos(), public.alternar_favorito(uuid) from public, anon;
grant execute on function public.meus_favoritos(), public.alternar_favorito(uuid) to authenticated;

-- LGPD: favoritos entram na exportação e saem na exclusão da conta.
create or replace function public.exportar_meus_dados() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pid uuid; res jsonb;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  select id into pid from personal_trainers where profile_id = uid;
  select jsonb_build_object(
    'exportado_em', now(),
    'conta', (select jsonb_build_object('id', u.id, 'email', u.email, 'criada_em', u.created_at) from auth.users u where u.id = uid),
    'perfil', (select to_jsonb(p) from profiles p where p.id = uid),
    'personal', (select to_jsonb(t) from personal_trainers t where t.profile_id = uid),
    'agendamentos', coalesce((select jsonb_agg(to_jsonb(a)) from agendamentos a where a.aluno_id = uid or a.personal_id = pid), '[]'),
    'pagamentos', coalesce((select jsonb_agg(to_jsonb(g)) from pagamentos g where g.agendamento_id in (select id from agendamentos where aluno_id = uid or personal_id = pid)), '[]'),
    'avaliacoes', coalesce((select jsonb_agg(to_jsonb(v)) from avaliacoes v where v.aluno_id = uid or v.personal_id = pid), '[]'),
    'mensagens', coalesce((select jsonb_agg(to_jsonb(m)) from mensagens m where m.autor_id = uid), '[]'),
    'denuncias', coalesce((select jsonb_agg(to_jsonb(d)) from denuncias d where d.autor_id = uid), '[]'),
    'sos', coalesce((select jsonb_agg(to_jsonb(s)) from sos_eventos s where s.acionado_por = uid), '[]'),
    'consentimentos', coalesce((select jsonb_agg(to_jsonb(c)) from consentimentos c where c.user_id = uid), '[]'),
    'favoritos', coalesce((select jsonb_agg(to_jsonb(f)) from favoritos f where f.aluno_id = uid), '[]')
  ) into res;
  return res;
end $$;

create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); pid uuid;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  select id into pid from personal_trainers where profile_id = uid;
  if exists (select 1 from agendamentos where (aluno_id = uid or personal_id = pid)
             and status in ('pendente_pagamento','confirmado','em_andamento')) then
    raise exception 'Você tem treinos em aberto. Cancele ou conclua antes de excluir a conta.';
  end if;
  update mensagens set texto = '[mensagem removida]' where autor_id = uid;
  update denuncias set descricao = null where autor_id = uid;
  delete from compartilhamentos where agendamento_id in (select id from agendamentos where aluno_id = uid or personal_id = pid);
  update sos_eventos set latitude = null, longitude = null where acionado_por = uid;
  delete from favoritos where aluno_id = uid or personal_id = pid;
  if pid is not null then
    update personal_trainers set bio = null, galeria_urls = '{}', disponivel = false, cref_validado = false,
      mensagem_disponibilidade = null, sinal_verde_ativo = false, sinal_verde_local = null, sinal_verde_ate = null where id = pid;
  end if;
  update profiles set nome = 'Usuário removido', telefone = null, avatar_url = null, data_nascimento = null,
    nome_emergencia = null, telefone_emergencia = null where id = uid;
  delete from consentimentos where user_id = uid;
  delete from auth.sessions where user_id = uid;
  delete from auth.refresh_tokens where user_id = uid::text;
  update auth.users set email = 'excluido-' || uid || '@removed.invalid', phone = null, encrypted_password = null,
    raw_user_meta_data = '{}'::jsonb, banned_until = 'infinity' where id = uid;
end $$;

revoke all on function public.exportar_meus_dados(), public.excluir_minha_conta() from public, anon;
grant execute on function public.exportar_meus_dados(), public.excluir_minha_conta() to authenticated;
