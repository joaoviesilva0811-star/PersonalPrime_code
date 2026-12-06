-- Privacidade e dados (LGPD): consentimentos, exportação e exclusão de conta
create table if not exists public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  documento text not null check (documento in ('termos','privacidade','seguranca','cancelamento')),
  versao text not null,
  aceito_em timestamptz not null default now()
);
create index if not exists consentimentos_user on public.consentimentos (user_id);
alter table public.consentimentos enable row level security;
drop policy if exists consent_read on public.consentimentos;
create policy consent_read on public.consentimentos for select using (user_id = auth.uid());
revoke all on public.consentimentos from anon, authenticated;
grant select on public.consentimentos to authenticated;

-- handle_new_user registra o aceite vindo do cadastro (metadata.consentimento_versao)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r text := coalesce(m->>'role','aluno');
begin
  if r not in ('aluno','personal') then r := 'aluno'; end if;
  insert into profiles (id, role, nome, telefone, data_nascimento, nome_emergencia, telefone_emergencia)
  values (new.id, r, coalesce(nullif(m->>'nome',''), 'Usuário'), m->>'telefone',
          nullif(m->>'data_nascimento','')::date, m->>'nome_emergencia', m->>'telefone_emergencia');
  if r = 'personal' then
    insert into personal_trainers (profile_id, cref, especialidades, preco_hora, bio)
    values (new.id, coalesce(m->>'cref',''),
            coalesce(array(select jsonb_array_elements_text(m->'especialidades')), '{}'),
            coalesce(nullif(m->>'preco_hora','')::numeric, 100), m->>'bio');
  end if;
  if nullif(m->>'consentimento_versao','') is not null then
    insert into consentimentos (user_id, documento, versao)
    select new.id, d, m->>'consentimento_versao' from unnest(array['termos','privacidade']) d;
  end if;
  return new;
end $$;

create or replace function public.registrar_consentimento(p_documento text, p_versao text) returns void
language sql security definer set search_path = public as $$
  insert into consentimentos (user_id, documento, versao) select auth.uid(), p_documento, p_versao where auth.uid() is not null;
$$;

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
    'consentimentos', coalesce((select jsonb_agg(to_jsonb(c)) from consentimentos c where c.user_id = uid), '[]')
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

revoke all on function public.exportar_meus_dados(), public.excluir_minha_conta(), public.registrar_consentimento(text,text) from public, anon;
grant execute on function public.exportar_meus_dados(), public.excluir_minha_conta(), public.registrar_consentimento(text,text) to authenticated;
