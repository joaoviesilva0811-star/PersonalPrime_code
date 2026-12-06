-- Personal Prime — schema inicial
-- Princípios: toda escrita sensível passa por RPC (security definer) ou Edge Function;
-- o cliente NUNCA calcula comissão, reembolso ou valida raio de check-in.

create extension if not exists pgcrypto;

-- ───────────────────────── tabelas ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('aluno','personal')),
  nome text not null,
  telefone text,
  avatar_url text,
  data_nascimento date,
  nome_emergencia text,
  telefone_emergencia text,
  created_at timestamptz not null default now()
);

create table public.personal_trainers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  cref text not null,
  cref_validado boolean not null default false,          -- RN02: só aparece no catálogo se validado (por admin)
  especialidades text[] not null default '{}',
  preco_hora numeric(10,2) not null check (preco_hora between 30 and 1000),
  bio text,
  galeria_urls text[] not null default '{}',
  disponivel boolean not null default false,
  mensagem_disponibilidade text,
  latitude numeric(10,7) not null default -23.5614,
  longitude numeric(10,7) not null default -46.6559,
  bairro text not null default 'São Paulo',
  sinal_verde_ativo boolean not null default false,
  sinal_verde_local text,
  sinal_verde_ate timestamptz
);

create table public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles(id),
  personal_id uuid not null references public.personal_trainers(id),
  inicio timestamptz not null,
  fim timestamptz not null,
  valor numeric(10,2) not null check (valor > 0),
  participantes integer not null default 1 check (participantes between 1 and 4),   -- RN14
  status text not null default 'pendente_pagamento' check (status in
    ('pendente_pagamento','confirmado','em_andamento','concluido','cancelado_aluno','cancelado_personal')),
  local_tipo text not null default 'academia' check (local_tipo in ('academia','parque','domicilio','online')),
  local_nome text,
  ponto_latitude numeric(10,7) not null,
  ponto_longitude numeric(10,7) not null,
  checkin_aluno_em timestamptz,
  checkin_personal_em timestamptz,
  avaliado boolean not null default false,
  reembolso numeric(10,2),
  expira_em timestamptz,                                  -- RN11
  created_at timestamptz not null default now(),
  check (fim > inicio)
);
-- impede reserva dupla do mesmo horário (cancelados liberam o slot)
create unique index agendamentos_slot_unico on public.agendamentos (personal_id, inicio)
  where status not in ('cancelado_aluno','cancelado_personal');
create index on public.agendamentos (aluno_id, inicio);
create index on public.agendamentos (personal_id, inicio);

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null unique references public.agendamentos(id) on delete cascade,
  valor numeric(10,2) not null,
  -- RN03: calculado SEMPRE no banco
  valor_personal numeric(10,2) generated always as (round(valor * 0.85, 2)) stored,
  valor_plataforma numeric(10,2) generated always as (round(valor - round(valor * 0.85, 2), 2)) stored,
  status text not null default 'pendente' check (status in ('pendente','pago','reembolsado')),
  codigo_pix text,
  gateway_id text,
  pago_em timestamptz,
  created_at timestamptz not null default now()
);

create table public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles(id),
  personal_id uuid not null references public.personal_trainers(id),
  agendamento_id uuid not null unique references public.agendamentos(id),   -- RN15
  nota integer not null check (nota between 1 and 5),
  comentario text check (char_length(comentario) <= 500),
  created_at timestamptz not null default now()
);

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  autor_id uuid not null references public.profiles(id),
  texto text not null check (char_length(texto) between 1 and 2000),
  criado_em timestamptz not null default now(),
  lida_em timestamptz
);
create index on public.mensagens (agendamento_id, criado_em);

create table public.sos_eventos (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id),
  acionado_por uuid not null references public.profiles(id),
  latitude numeric(10,7), longitude numeric(10,7),
  criado_em timestamptz not null default now()
);

create table public.denuncias (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id),
  autor_id uuid not null references public.profiles(id),
  motivo text not null,
  descricao text,
  created_at timestamptz not null default now()
);

create table public.compartilhamentos (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  token text not null unique,
  expira_em timestamptz not null,                          -- RN13: +4h
  ultima_lat numeric(10,7), ultima_lng numeric(10,7), atualizado_em timestamptz
);

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.eh_participante(ag uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from agendamentos a join personal_trainers pt on pt.id = a.personal_id
    where a.id = ag and (a.aluno_id = auth.uid() or pt.profile_id = auth.uid()));
$$;

create or replace function public.distancia_m(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric)
returns double precision language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2)));
$$;

-- cria profile (+ personal_trainers) a partir dos metadados do signUp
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
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- marca agendamento como avaliado
create or replace function public.marcar_avaliado() returns trigger
language plpgsql security definer set search_path = public as $$
begin update agendamentos set avaliado = true where id = new.agendamento_id; return new; end $$;
create trigger trg_avaliacao_marca after insert on public.avaliacoes
  for each row execute function public.marcar_avaliado();

-- ───────────────────────── views ─────────────────────────
create or replace view public.public_personal_trainers as
select pt.id, pt.profile_id, p.nome, coalesce(p.avatar_url,'') as avatar_url, pt.cref, pt.especialidades,
       pt.preco_hora, coalesce(pt.bio,'') as bio, pt.galeria_urls, pt.disponivel,
       coalesce(pt.mensagem_disponibilidade,'') as mensagem_disponibilidade,
       pt.latitude, pt.longitude, pt.bairro,
       (pt.sinal_verde_ativo and (pt.sinal_verde_ate is null or pt.sinal_verde_ate > now())) as sinal_verde_ativo,
       pt.sinal_verde_local, pt.sinal_verde_ate,
       coalesce(round(avg(av.nota)::numeric, 1), 0) as rating,
       count(av.id)::int as total_avaliacoes
from personal_trainers pt
join profiles p on p.id = pt.profile_id
left join avaliacoes av on av.personal_id = pt.id
where pt.cref_validado                                   -- RN02
group by pt.id, p.id;

create or replace view public.agendamentos_detalhe as
select a.*, al.nome as aluno_nome, pp.nome as personal_nome, coalesce(pp.avatar_url,'') as personal_avatar
from agendamentos a
join profiles al on al.id = a.aluno_id
join personal_trainers pt on pt.id = a.personal_id
join profiles pp on pp.id = pt.profile_id
where a.aluno_id = auth.uid() or pt.profile_id = auth.uid();

create or replace view public.avaliacoes_detalhe as
select av.*, split_part(p.nome,' ',1) || coalesce(' ' || left(nullif(split_part(p.nome,' ',2),''),1) || '.', '') as aluno_nome
from avaliacoes av join profiles p on p.id = av.aluno_id;

-- ───────────────────────── RPCs ─────────────────────────
create or replace function public.horarios_ocupados(p_personal uuid, p_de timestamptz, p_ate timestamptz)
returns table (inicio timestamptz) language sql stable security definer set search_path = public as $$
  select a.inicio from agendamentos a
  where a.personal_id = p_personal and a.inicio >= p_de and a.inicio < p_ate
    and a.status not in ('cancelado_aluno','cancelado_personal')
    and (a.status <> 'pendente_pagamento' or a.expira_em > now());
$$;

create or replace function public.expirar_reservas() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update agendamentos set status = 'cancelado_aluno' where status = 'pendente_pagamento' and expira_em <= now();
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.criar_agendamento(
  p_personal uuid, p_inicio timestamptz, p_fim timestamptz, p_participantes integer,
  p_local_tipo text, p_local_nome text, p_lat numeric, p_lng numeric) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_preco numeric; v_id uuid;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  if not exists (select 1 from profiles where id = uid and role = 'aluno') then raise exception 'apenas alunos agendam'; end if;
  -- RN01: telefone verificado por SMS
  if not exists (select 1 from auth.users where id = uid and phone_confirmed_at is not null) then
    raise exception 'telefone não verificado'; end if;
  if p_inicio <= now() then raise exception 'horário no passado'; end if;
  select preco_hora into v_preco from personal_trainers where id = p_personal and cref_validado;
  if v_preco is null then raise exception 'personal indisponível'; end if;
  perform expirar_reservas();                                   -- RN11: libera slots vencidos
  begin
    insert into agendamentos (aluno_id, personal_id, inicio, fim, valor, participantes, local_tipo, local_nome,
                              ponto_latitude, ponto_longitude, expira_em)
    values (uid, p_personal, p_inicio, p_fim, v_preco, least(greatest(p_participantes,1),4), p_local_tipo, p_local_nome,
            p_lat, p_lng, now() + interval '15 minutes')
    returning id into v_id;
  exception when unique_violation then raise exception 'horário ocupado'; end;
  return v_id;
end $$;

-- RN09: validação do raio de 50 m SEMPRE no servidor
create or replace function public.fazer_checkin(p_agendamento uuid, p_lat numeric, p_lng numeric) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos%rowtype; souAluno boolean; souPersonal boolean;
begin
  select * into a from agendamentos where id = p_agendamento for update;
  if not found then raise exception 'agendamento não encontrado'; end if;
  souAluno := a.aluno_id = auth.uid();
  souPersonal := exists (select 1 from personal_trainers where id = a.personal_id and profile_id = auth.uid());
  if not (souAluno or souPersonal) then raise exception 'sem permissão'; end if;
  if a.status <> 'confirmado' then raise exception 'treino não está confirmado'; end if;
  if distancia_m(p_lat, p_lng, a.ponto_latitude, a.ponto_longitude) > 50 then
    raise exception 'fora do raio de 50 m do ponto combinado'; end if;
  if souAluno then update agendamentos set checkin_aluno_em = coalesce(checkin_aluno_em, now()) where id = a.id;
  else update agendamentos set checkin_personal_em = coalesce(checkin_personal_em, now()) where id = a.id; end if;
  update agendamentos set status = 'em_andamento'
   where id = a.id and checkin_aluno_em is not null and checkin_personal_em is not null;
end $$;

create or replace function public.finalizar_treino(p_agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not eh_participante(p_agendamento) then raise exception 'sem permissão'; end if;
  update agendamentos set status = 'concluido' where id = p_agendamento and status = 'em_andamento';
end $$;

create or replace function public.criar_compartilhamento(p_agendamento uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t text := encode(gen_random_bytes(16), 'hex');
begin
  if not eh_participante(p_agendamento) then raise exception 'sem permissão'; end if;
  insert into compartilhamentos (agendamento_id, token, expira_em) values (p_agendamento, t, now() + interval '4 hours');
  return t;
end $$;

create or replace function public.publicar_posicao(p_agendamento uuid, p_lat numeric, p_lng numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not eh_participante(p_agendamento) then raise exception 'sem permissão'; end if;
  update compartilhamentos set ultima_lat = p_lat, ultima_lng = p_lng, atualizado_em = now()
   where agendamento_id = p_agendamento and expira_em > now();
end $$;

-- link público (contato de emergência, sem login): só devolve posição enquanto válido
create or replace function public.ver_compartilhamento(p_token text)
returns table (ultima_lat numeric, ultima_lng numeric, atualizado_em timestamptz, expira_em timestamptz)
language sql stable security definer set search_path = public as $$
  select ultima_lat, ultima_lng, atualizado_em, expira_em from compartilhamentos
  where token = p_token and expira_em > now();
$$;

-- ───────────────────────── RLS ─────────────────────────
alter table profiles enable row level security;
alter table personal_trainers enable row level security;
alter table agendamentos enable row level security;
alter table pagamentos enable row level security;
alter table avaliacoes enable row level security;
alter table mensagens enable row level security;
alter table sos_eventos enable row level security;
alter table denuncias enable row level security;
alter table compartilhamentos enable row level security;

create policy profiles_self_read on profiles for select using (id = auth.uid());
create policy profiles_self_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy pt_read on personal_trainers for select to authenticated using (cref_validado or profile_id = auth.uid());
create policy pt_owner_update on personal_trainers for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy ag_participantes_read on agendamentos for select using (
  aluno_id = auth.uid() or exists (select 1 from personal_trainers pt where pt.id = personal_id and pt.profile_id = auth.uid()));
-- sem policies de insert/update/delete em agendamentos: tudo via RPC

create policy pg_read on pagamentos for select using (eh_participante(agendamento_id));

create policy av_read on avaliacoes for select to authenticated using (true);
create policy av_insert on avaliacoes for insert with check (
  aluno_id = auth.uid() and exists (select 1 from agendamentos a where a.id = agendamento_id
    and a.aluno_id = auth.uid() and a.status = 'concluido' and a.personal_id = avaliacoes.personal_id));

create policy msg_read on mensagens for select using (eh_participante(agendamento_id));
create policy msg_insert on mensagens for insert with check (            -- RN10: só após pagamento
  autor_id = auth.uid() and eh_participante(agendamento_id) and exists (
    select 1 from agendamentos a where a.id = agendamento_id and a.status in ('confirmado','em_andamento','concluido')));

create policy sos_insert on sos_eventos for insert with check (acionado_por = auth.uid() and eh_participante(agendamento_id));
create policy sos_read on sos_eventos for select using (acionado_por = auth.uid());
create policy den_insert on denuncias for insert with check (autor_id = auth.uid() and eh_participante(agendamento_id));
create policy den_read on denuncias for select using (autor_id = auth.uid());
create policy comp_read on compartilhamentos for select using (eh_participante(agendamento_id));

-- privilégios de coluna (impede o cliente de alterar role, cref_validado etc.)
revoke update on profiles from authenticated, anon;
grant update (nome, telefone, avatar_url, nome_emergencia, telefone_emergencia) on profiles to authenticated;
revoke update on personal_trainers from authenticated, anon;
grant update (disponivel, mensagem_disponibilidade, bio, preco_hora, especialidades, galeria_urls, latitude, longitude,
              bairro, sinal_verde_ativo, sinal_verde_local, sinal_verde_ate) on personal_trainers to authenticated;
revoke all on public.public_personal_trainers, public.agendamentos_detalhe, public.avaliacoes_detalhe from anon;
grant select on public.public_personal_trainers, public.agendamentos_detalhe, public.avaliacoes_detalhe to authenticated;
grant execute on function public.ver_compartilhamento(text) to anon, authenticated;
revoke execute on function public.expirar_reservas() from anon, authenticated;

-- ───────────────────────── Realtime ─────────────────────────
alter publication supabase_realtime add table agendamentos, mensagens, personal_trainers, sos_eventos;

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values
  ('avatars','avatars',true), ('galeria','galeria',true), ('documentos','documentos',false)
on conflict (id) do nothing;

create policy storage_own_write on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','galeria','documentos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_own_update on storage.objects for update to authenticated
  using (bucket_id in ('avatars','galeria','documentos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_own_delete on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','galeria','documentos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_public_read on storage.objects for select using (bucket_id in ('avatars','galeria'));
create policy storage_docs_read on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
