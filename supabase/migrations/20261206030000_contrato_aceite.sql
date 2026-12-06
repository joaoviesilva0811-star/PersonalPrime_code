-- Contrato obrigatório: aceite registrado em consentimentos e exigido no servidor
alter table public.consentimentos drop constraint if exists consentimentos_documento_check;
alter table public.consentimentos add constraint consentimentos_documento_check check (documento in (
  'termos','privacidade','seguranca','comunidade','permissoes',
  'contrato-aluno','cancelamento','saude-aluno',
  'contrato-personal','pagamentos','divulgacao-personal','conduta-personal','termos-personal'));
alter table public.consentimentos add column if not exists plataforma text;

create or replace function public.aceitar_contrato(p_versao text, p_docs text[], p_plataforma text default null) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r text; agora timestamptz := now();
begin
  if uid is null then raise exception 'não autenticado'; end if;
  select role into r from profiles where id = uid;
  if r is null then raise exception 'perfil não encontrado'; end if;
  if not ((r = 'aluno' and 'contrato-aluno' = any(p_docs)) or (r = 'personal' and 'contrato-personal' = any(p_docs))) then
    raise exception 'contrato do perfil ausente';
  end if;
  insert into consentimentos (user_id, documento, versao, aceito_em, plataforma)
  select uid, d, p_versao, agora, left(p_plataforma, 20) from unnest(p_docs) d
  where not exists (select 1 from consentimentos c where c.user_id = uid and c.documento = d and c.versao = p_versao);
  return agora;
end $$;
revoke all on function public.aceitar_contrato(text, text[], text) from public, anon;
grant execute on function public.aceitar_contrato(text, text[], text) to authenticated;

-- cadastro não registra mais aceite (feito na tela de contrato)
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
  return new;
end $$;

create or replace function public.contrato_aceito(p_user uuid, p_doc text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from consentimentos where user_id = p_user and documento = p_doc);
$$;
grant execute on function public.contrato_aceito(uuid, text) to anon, authenticated;

create or replace view public.public_personal_trainers as
 SELECT pt.id, pt.profile_id, p.nome, COALESCE(p.avatar_url, ''::text) AS avatar_url, pt.cref, pt.especialidades,
    pt.preco_hora, COALESCE(pt.bio, ''::text) AS bio, pt.galeria_urls, pt.disponivel,
    COALESCE(pt.mensagem_disponibilidade, ''::text) AS mensagem_disponibilidade, pt.latitude, pt.longitude, pt.bairro,
    pt.sinal_verde_ativo AND (pt.sinal_verde_ate IS NULL OR pt.sinal_verde_ate > now()) AS sinal_verde_ativo,
    pt.sinal_verde_local, pt.sinal_verde_ate,
    COALESCE(round(avg(av.nota), 1), 0::numeric) AS rating, count(av.id)::integer AS total_avaliacoes
   FROM personal_trainers pt
     JOIN profiles p ON p.id = pt.profile_id
     LEFT JOIN avaliacoes av ON av.personal_id = pt.id
  WHERE pt.cref_validado AND public.contrato_aceito(pt.profile_id, 'contrato-personal')
  GROUP BY pt.id, p.id;

create or replace function public.exigir_contrato_agendamento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.contrato_aceito(new.aluno_id, 'contrato-aluno') then
    raise exception 'Aceite o Contrato de Uso do Aluno para agendar.';
  end if;
  if not exists (select 1 from personal_trainers pt where pt.id = new.personal_id and public.contrato_aceito(pt.profile_id, 'contrato-personal')) then
    raise exception 'Este personal ainda não está habilitado para receber agendamentos.';
  end if;
  return new;
end $$;
drop trigger if exists trg_exigir_contrato on public.agendamentos;
create trigger trg_exigir_contrato before insert on public.agendamentos
  for each row execute function public.exigir_contrato_agendamento();
