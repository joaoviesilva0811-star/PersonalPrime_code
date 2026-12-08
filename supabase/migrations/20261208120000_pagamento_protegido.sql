-- Personal Prime — Pagamento protegido, aula em grupo e segurança
--
-- • O dinheiro do aluno fica guardado na plataforma e só vai para a carteira do personal depois do treino.
-- • Reserva: 30 min para pagar o Pix (o mesmo prazo mínimo do Pix no gateway). Um Pix que chega depois volta inteiro.
-- • Código de início: o aluno vê o código de 4 dígitos só no local (GPS, até 50 m); o personal digita
--   o código para começar. 5 erros bloqueiam novas tentativas por 10 minutos.
-- • Confirmação dupla: o personal finaliza; quem pagou confirma (libera na hora) ou contesta.
--   Sem resposta, libera sozinho em 24 h (48 h nos 5 primeiros treinos do personal).
-- • Aula em grupo: o organizador paga tudo, ou cada pessoa paga a sua parte por convite (código de 8 letras).
--   O grupo precisa fechar até 2 h depois da reserva e no máximo 1 h antes do treino; se não fechar,
--   o organizador cobre as vagas, reduz o grupo ou tudo é devolvido.
-- • Cancelamento do aluno, por parte: com 2 h ou mais, 100%; de 2 h a 30 min, 50%; depois disso ou falta, 0%.
-- • Falha do personal (cancelamento com menos de 24 h ou ausência): reembolso total, R$ 10 de crédito e ocorrência.
--   3 ocorrências em 30 dias suspendem o personal por 7 dias.
-- • Reembolso sempre para a conta de origem (estorno do Pix), executado pela função processar-reembolsos.
-- • Carteira do personal com extrato e saque por Pix; PAR-Q; bloqueio; denúncia; chat que barra contatos externos.
-- As mesmas regras, para prévia na tela, ficam em lib/rules.ts.
--
-- Depois de aplicar, registre a URL das funções (fora do repositório, uma vez por projeto):
--   insert into interno.config values ('functions_url', 'https://<ref>.supabase.co/functions/v1')
--   on conflict (chave) do update set valor = excluded.valor;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
create extension if not exists pg_net with schema extensions;

-- ───────────────────────── modelo antigo ─────────────────────────
-- Produção sem nenhum agendamento ou pagamento: a troca de estrutura não perde dados.
drop trigger if exists trg_avaliacao_marca on public.avaliacoes;
drop function if exists public.marcar_avaliado();
drop function if exists public.meus_agendamentos();
drop view if exists interno.agendamentos_detalhe;
drop function if exists public.personais_publicos();
drop view if exists interno.public_personal_trainers;
drop function if exists public.criar_agendamento(uuid, timestamptz, timestamptz, integer, text, text, numeric, numeric);
drop function if exists public.finalizar_treino(uuid);
drop function if exists public.fazer_checkin(uuid, numeric, numeric);
drop function if exists public.expirar_reservas();
drop table if exists public.pagamentos;

-- ───────────────────────── personal_trainers ─────────────────────────
alter table public.personal_trainers
  add column if not exists preco_pessoa_extra numeric(10,2) not null default 0,
  add column if not exists suspenso_ate timestamptz;
update public.personal_trainers set preco_pessoa_extra = round(preco_hora * 0.5) where preco_pessoa_extra = 0;
alter table public.personal_trainers drop constraint if exists personal_trainers_preco_extra_check;
alter table public.personal_trainers add constraint personal_trainers_preco_extra_check
  check (preco_pessoa_extra >= 0 and preco_pessoa_extra <= preco_hora);
grant update (preco_pessoa_extra) on public.personal_trainers to authenticated;

-- ───────────────────────── agendamentos ─────────────────────────
alter table public.agendamentos drop column if exists avaliado, drop column if exists reembolso;
alter table public.agendamentos drop constraint if exists agendamentos_status_check;
alter table public.agendamentos add constraint agendamentos_status_check check (status in (
  'pendente_pagamento',  -- reserva feita, aguardando o primeiro Pix (30 min)
  'aguardando_grupo',    -- organizador pagou a parte dele; convidados pagando as suas
  'confirmado',          -- tudo pago; dinheiro guardado
  'em_andamento',        -- o personal digitou o código de início
  'concluido',           -- finalizado; liberação em 24/48 h ou na confirmação de quem pagou
  'nao_compareceu',      -- o aluno faltou (registrado pelo personal no local)
  'cancelado_aluno', 'cancelado_personal',
  'expirado',            -- sem pagamento a tempo ou grupo que não fechou
  'nao_realizado'));     -- ninguém iniciou o treino: tudo devolvido
alter table public.agendamentos
  add column if not exists modo_pagamento text not null default 'organizador',
  add column if not exists preco_base numeric(10,2),
  add column if not exists preco_extra numeric(10,2) not null default 0,
  add column if not exists grupo_ate timestamptz,
  add column if not exists convite_token text,
  add column if not exists iniciado_em timestamptz,
  add column if not exists finalizado_em timestamptz,
  add column if not exists motivo_cancelamento text,
  add column if not exists cancelado_em timestamptz,
  add column if not exists atualizado_em timestamptz not null default now();
alter table public.agendamentos drop constraint if exists agendamentos_modo_pagamento_check;
alter table public.agendamentos add constraint agendamentos_modo_pagamento_check check (modo_pagamento in ('organizador','individual'));
update public.agendamentos set preco_base = valor where preco_base is null;
alter table public.agendamentos alter column preco_base set not null;
create unique index if not exists agendamentos_convite_unico on public.agendamentos (convite_token) where convite_token is not null;

-- O mesmo personal não pode ter dois treinos ativos que se sobrepõem (não só o mesmo início).
create extension if not exists btree_gist with schema extensions;
drop index if exists public.agendamentos_slot_unico;
alter table public.agendamentos drop constraint if exists agendamentos_sem_sobreposicao;
alter table public.agendamentos add constraint agendamentos_sem_sobreposicao
  exclude using gist (personal_id with =, tstzrange(inicio, fim, '[)') with &&)
  where (status in ('pendente_pagamento','aguardando_grupo','confirmado','em_andamento','concluido','nao_compareceu'));
create index if not exists agendamentos_abertos_idx on public.agendamentos (status, inicio)
  where status in ('pendente_pagamento','aguardando_grupo','confirmado','em_andamento');

create or replace function interno.tocar_atualizado() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists trg_agendamento_atualizado on public.agendamentos;
create trigger trg_agendamento_atualizado before update on public.agendamentos
  for each row execute function interno.tocar_atualizado();

-- Dados que só podem sair do banco por função: endereço exato e código de início.
create table if not exists interno.locais_privados (
  agendamento_id uuid primary key references public.agendamentos(id) on delete cascade,
  local_nome text,
  latitude numeric(10,7) not null,
  longitude numeric(10,7) not null
);
create table if not exists interno.codigos_inicio (
  agendamento_id uuid primary key references public.agendamentos(id) on delete cascade,
  codigo text not null check (codigo ~ '^[0-9]{4}$'),
  tentativas smallint not null default 0,
  bloqueado_ate timestamptz
);
create table if not exists interno.config (chave text primary key, valor text not null);
create table if not exists interno.cron_nonces (nonce text primary key, expira_em timestamptz not null);

-- Dados de recebimento do personal (CPF e chave Pix): nunca lidos diretamente pelo app.
create table if not exists interno.dados_recebimento (
  personal_id uuid primary key references public.personal_trainers(id) on delete cascade,
  titular text not null,
  cpf text not null check (cpf ~ '^[0-9]{11}$'),
  chave_tipo text not null check (chave_tipo in ('cpf','email','telefone','aleatoria')),
  chave text not null,
  atualizado_em timestamptz not null default now()
);

-- ───────────────────────── pagamentos e partes ─────────────────────────
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  pagador_id uuid not null references public.profiles(id),
  finalidade text not null check (finalidade in ('reserva','minha_cota','cobrir','reduzir')),
  valor numeric(10,2) not null check (valor > 0),
  valor_credito numeric(10,2) not null default 0 check (valor_credito >= 0 and valor_credito <= valor),
  valor_pix numeric(10,2) generated always as (valor - valor_credito) stored,
  status text not null default 'pendente' check (status in ('pendente','pago','expirado','cancelado')),
  codigo_pix text,
  qr_code_base64 text,
  gateway_id text unique,
  expira_em timestamptz not null,
  pago_em timestamptz,
  criado_em timestamptz not null default now()
);
create index pagamentos_agendamento_idx on public.pagamentos (agendamento_id);
create index pagamentos_pagador_idx on public.pagamentos (pagador_id, status);

-- Cada pessoa da aula é uma "vaga" com valor próprio. No modo organizador há uma única parte com o total.
-- "ajuste" é o valor extra pago pelo organizador ao reduzir o grupo.
create table public.cotas (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  tipo text not null default 'vaga' check (tipo in ('vaga','ajuste')),
  numero smallint check (numero between 1 and 4),
  participante_id uuid references public.profiles(id),
  pagador_id uuid references public.profiles(id),
  pagamento_id uuid references public.pagamentos(id) on delete set null,
  valor numeric(10,2) not null check (valor > 0),
  status text not null default 'aberta' check (status in ('aberta','reservada','paga','cancelada','reembolsada')),
  reservada_ate timestamptz,
  pago_em timestamptz,
  cancelada_em timestamptz,
  reembolso numeric(10,2) not null default 0 check (reembolso >= 0),
  retido numeric(10,2),
  liberar_em timestamptz,
  liberada_em timestamptz,
  confirmada_em timestamptz,
  contestada_em timestamptz,
  criado_em timestamptz not null default now(),
  check ((tipo = 'vaga') = (numero is not null))
);
create unique index cotas_vaga_ativa on public.cotas (agendamento_id, numero)
  where tipo = 'vaga' and status in ('aberta','reservada','paga');
create index cotas_agendamento_idx on public.cotas (agendamento_id);
create index cotas_participante_idx on public.cotas (participante_id);
create index cotas_pagador_idx on public.cotas (pagador_id);
create index cotas_pagamento_idx on public.cotas (pagamento_id);
create index cotas_liberacao_idx on public.cotas (liberar_em) where liberada_em is null and liberar_em is not null;

create table public.reembolsos (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  pagamento_id uuid not null references public.pagamentos(id) on delete cascade,
  cota_id uuid references public.cotas(id) on delete set null,
  beneficiario_id uuid not null references public.profiles(id),
  valor numeric(10,2) not null check (valor >= 0),                         -- volta por estorno do Pix
  valor_credito numeric(10,2) not null default 0 check (valor_credito >= 0), -- volta como crédito no app
  motivo text not null,
  status text not null default 'pendente' check (status in ('pendente','processando','concluido','falhou')),
  tentativas smallint not null default 0,
  proximo_em timestamptz not null default now(),
  processando_desde timestamptz,
  gateway_refund_id text,
  erro text,
  criado_em timestamptz not null default now(),
  concluido_em timestamptz
);
create index reembolsos_fila_idx on public.reembolsos (proximo_em) where status = 'pendente';
create index reembolsos_agendamento_idx on public.reembolsos (agendamento_id);
create index reembolsos_beneficiario_idx on public.reembolsos (beneficiario_id);
create index reembolsos_pagamento_idx on public.reembolsos (pagamento_id);
create index reembolsos_cota_idx on public.reembolsos (cota_id);

create table public.creditos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  saldo numeric(10,2) not null check (saldo >= 0),
  motivo text not null,
  agendamento_id uuid references public.agendamentos(id) on delete set null,
  expira_em timestamptz not null,
  criado_em timestamptz not null default now()
);
create index creditos_aluno_idx on public.creditos (aluno_id);
create index creditos_agendamento_idx on public.creditos (agendamento_id);

create table public.saques (
  id uuid primary key default gen_random_uuid(),
  personal_id uuid not null references public.personal_trainers(id) on delete cascade,
  valor numeric(10,2) not null check (valor >= 20),
  status text not null default 'solicitado' check (status in ('solicitado','pago','recusado')),
  chave_pix_mascarada text,
  solicitado_em timestamptz not null default now(),
  processado_em timestamptz,
  observacao text
);
create index saques_personal_idx on public.saques (personal_id, solicitado_em desc);

create table public.carteira_lancamentos (
  id uuid primary key default gen_random_uuid(),
  personal_id uuid not null references public.personal_trainers(id) on delete cascade,
  tipo text not null check (tipo in ('treino','cancelamento','ausencia_aluno','saque','saque_devolvido','ajuste')),
  valor numeric(10,2) not null,        -- positivo entra, negativo sai
  bruto numeric(10,2),                 -- valor retido do aluno, antes da taxa
  taxa numeric(10,2),                  -- taxa da plataforma (15%)
  agendamento_id uuid references public.agendamentos(id) on delete set null,
  cota_id uuid unique references public.cotas(id) on delete set null,   -- uma liberação por parte
  saque_id uuid references public.saques(id) on delete set null,
  descricao text,
  criado_em timestamptz not null default now()
);
create index lancamentos_personal_idx on public.carteira_lancamentos (personal_id, criado_em desc);
create index lancamentos_agendamento_idx on public.carteira_lancamentos (agendamento_id);
create index lancamentos_saque_idx on public.carteira_lancamentos (saque_id);

create table public.contestacoes (
  id uuid primary key default gen_random_uuid(),
  agendamento_id uuid not null references public.agendamentos(id) on delete cascade,
  autor_id uuid not null references public.profiles(id),
  motivo text not null check (motivo in ('nao_aconteceu','incompleto','conduta','cobranca','outro')),
  descricao text check (char_length(descricao) <= 1000),
  status text not null default 'aberta' check (status in ('aberta','procedente','improcedente','rejeitada_auto')),
  congela boolean not null default true,
  resposta text,
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz,
  unique (agendamento_id, autor_id)
);
create index contestacoes_autor_idx on public.contestacoes (autor_id, criado_em desc);

create table public.ocorrencias_personal (
  id uuid primary key default gen_random_uuid(),
  personal_id uuid not null references public.personal_trainers(id) on delete cascade,
  agendamento_id uuid references public.agendamentos(id) on delete set null,
  tipo text not null check (tipo in ('ausencia','cancelamento_tardio')),
  criado_em timestamptz not null default now()
);
create index ocorrencias_personal_idx on public.ocorrencias_personal (personal_id, criado_em desc);
create index ocorrencias_agendamento_idx on public.ocorrencias_personal (agendamento_id);

-- PAR-Q (questionário de prontidão para atividade física): 7 respostas, válido por 12 meses.
create table public.saude_parq (
  aluno_id uuid primary key references public.profiles(id) on delete cascade,
  respostas boolean[] not null check (array_length(respostas, 1) = 7 and array_position(respostas, null) is null),
  alguma_sim boolean generated always as (true = any(respostas)) stored,
  liberacao_medica boolean not null default false,
  observacoes text check (char_length(observacoes) <= 500),
  consentido_em timestamptz not null,
  valido_ate timestamptz not null,
  atualizado_em timestamptz not null default now()
);

create table public.bloqueios (
  autor_id uuid not null references public.profiles(id) on delete cascade,
  bloqueado_id uuid not null references public.profiles(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (autor_id, bloqueado_id),
  check (autor_id <> bloqueado_id)
);
create index bloqueios_bloqueado_idx on public.bloqueios (bloqueado_id);

-- Denúncia pode vir de um treino ou do perfil (sem treino).
alter table public.denuncias alter column agendamento_id drop not null;
alter table public.denuncias add column if not exists denunciado_id uuid references public.profiles(id);
alter table public.denuncias add column if not exists status text not null default 'aberta';
alter table public.denuncias drop constraint if exists denuncias_status_check;
alter table public.denuncias add constraint denuncias_status_check check (status in ('aberta','em_analise','resolvida'));
create index if not exists denuncias_denunciado_idx on public.denuncias (denunciado_id);

-- Cada participante avalia uma vez.
alter table public.avaliacoes drop constraint if exists avaliacoes_agendamento_id_key;
create unique index if not exists avaliacoes_uma_por_aluno on public.avaliacoes (agendamento_id, aluno_id);

-- Mudanças nas partes e nos reembolsos avisam o app pelo Realtime do treino.
create or replace function interno.tocar_agendamento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.agendamentos set atualizado_em = now() where id = coalesce(new.agendamento_id, old.agendamento_id);
  return null;
end $$;
create trigger trg_cota_toca_agendamento after insert or update on public.cotas
  for each row execute function interno.tocar_agendamento();
create trigger trg_reembolso_toca_agendamento after insert or update on public.reembolsos
  for each row execute function interno.tocar_agendamento();

-- ───────────────────────── funções internas ─────────────────────────
create or replace function interno.novo_codigo() returns text
language sql volatile set search_path = '' as $$
  select lpad(((('x' || encode(extensions.gen_random_bytes(3), 'hex'))::bit(24)::int) % 10000)::text, 4, '0');
$$;

-- 8 caracteres sem 0/O e 1/I, fáceis de ditar e digitar.
create or replace function interno.novo_convite() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (get_byte(r.b, i) % 32) + 1, 1), '' order by i)
    from (select extensions.gen_random_bytes(8) as b) r, generate_series(0, 7) i;
$$;

create or replace function interno.so_convite(p text) returns text
language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- Faixas de reembolso quando o aluno cancela a sua parte.
create or replace function interno.pct_reembolso_aluno(p_inicio timestamptz) returns numeric
language sql stable set search_path = '' as $$
  select case when p_inicio - now() >= interval '2 hours' then 1.0
              when p_inicio - now() >= interval '30 minutes' then 0.5
              else 0.0 end;
$$;

create or replace function interno.parq_valido(p_aluno uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.saude_parq s where s.aluno_id = p_aluno and s.valido_ate > now()
                   and (not s.alguma_sim or s.liberacao_medica));
$$;

create or replace function interno.bloqueado_entre(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bloqueios x
                  where (x.autor_id = a and x.bloqueado_id = b) or (x.autor_id = b and x.bloqueado_id = a));
$$;

create or replace function interno.e_personal_do(p_ag uuid, p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.agendamentos a join public.personal_trainers pt on pt.id = a.personal_id
                  where a.id = p_ag and pt.profile_id = p_uid);
$$;

-- Quem tem parte paga neste treino (organizador ou convidado).
create or replace function interno.participante_pago(p_ag uuid, p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cotas c where c.agendamento_id = p_ag and c.status = 'paga'
                    and (c.participante_id = p_uid or c.pagador_id = p_uid));
$$;

-- Crédito disponível: saldo válido menos o que está reservado em cobranças ainda abertas.
create or replace function interno.saldo_creditos(p_aluno uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select greatest(
    coalesce((select sum(c.saldo) from public.creditos c where c.aluno_id = p_aluno and c.expira_em > now()), 0)
    - coalesce((select sum(g.valor_credito) from public.pagamentos g
                 where g.pagador_id = p_aluno and g.status = 'pendente' and g.expira_em > now()), 0), 0);
$$;

-- Usa os créditos que vencem primeiro.
create or replace function interno.consumir_creditos(p_aluno uuid, p_valor numeric) returns numeric
language plpgsql security definer set search_path = '' as $$
declare r record; resta numeric := p_valor; uso numeric;
begin
  -- tolerância de 1 h: a cobrança (até 30 min) foi montada quando o crédito ainda valia
  for r in select c.id, c.saldo from public.creditos c
            where c.aluno_id = p_aluno and c.saldo > 0 and c.expira_em > now() - interval '1 hour'
            order by c.expira_em for update loop
    exit when resta <= 0;
    uso := least(r.saldo, resta);
    update public.creditos set saldo = saldo - uso where id = r.id;
    resta := resta - uso;
  end loop;
  return p_valor - resta;
end $$;

-- Devolve parte de um pagamento: primeiro para o Pix de origem, o que foi pago com crédito volta como crédito.
create or replace function interno.devolver(p_pagamento uuid, p_cota uuid, p_valor numeric, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare pg public.pagamentos%rowtype; v_ja numeric; v_pix numeric; v_cred numeric;
begin
  if p_valor is null or p_valor <= 0 then return; end if;
  select * into pg from public.pagamentos where id = p_pagamento;
  if not found then return; end if;
  select coalesce(sum(r.valor), 0) into v_ja from public.reembolsos r where r.pagamento_id = pg.id;
  v_pix := least(p_valor, greatest(pg.valor_pix - v_ja, 0));
  v_cred := p_valor - v_pix;
  insert into public.reembolsos (agendamento_id, pagamento_id, cota_id, beneficiario_id, valor, valor_credito, motivo, status, concluido_em)
  values (pg.agendamento_id, pg.id, p_cota, pg.pagador_id, v_pix, v_cred, p_motivo,
          case when v_pix > 0 then 'pendente' else 'concluido' end, case when v_pix > 0 then null else now() end);
  if v_cred > 0 then
    insert into public.creditos (aluno_id, valor, saldo, motivo, agendamento_id, expira_em)
    values (pg.pagador_id, v_cred, v_cred, 'estorno_credito', pg.agendamento_id, now() + interval '90 days');
  end if;
end $$;

-- Cancela uma parte devolvendo p_pct do valor. A parte retida fica registrada em "retido".
create or replace function interno.reembolsar_cota(p_cota uuid, p_pct numeric, p_motivo text) returns numeric
language plpgsql security definer set search_path = '' as $$
declare c public.cotas%rowtype; v_ree numeric;
begin
  select * into c from public.cotas where id = p_cota for update;
  if not found or c.status in ('cancelada','reembolsada') then return 0; end if;
  if c.status <> 'paga' then
    update public.cotas set status = 'cancelada', cancelada_em = now(), reservada_ate = null where id = c.id;
    return 0;
  end if;
  if c.liberada_em is not null then raise exception 'Esta parte já foi liberada ao personal.'; end if;
  v_ree := round(c.valor * p_pct, 2);
  update public.cotas
     set status = case when v_ree >= c.valor then 'reembolsada' else 'cancelada' end,
         cancelada_em = now(), reembolso = v_ree, retido = c.valor - v_ree
   where id = c.id;
  perform interno.devolver(c.pagamento_id, c.id, v_ree, p_motivo);
  return v_ree;
end $$;

-- Libera uma parte para a carteira do personal (85%). Idempotente: uma liberação por parte.
create or replace function interno.liberar_cota(p_cota uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.cotas%rowtype; a public.agendamentos%rowtype; v_bruto numeric; v_liq numeric; v_tipo text;
begin
  select * into c from public.cotas where id = p_cota for update;
  if not found or c.liberada_em is not null or c.pago_em is null then return; end if;
  if c.status = 'paga' and c.contestada_em is not null then return; end if;
  v_bruto := case when c.status = 'paga' then c.valor else coalesce(c.retido, 0) end;
  update public.cotas set liberada_em = now() where id = c.id;
  if v_bruto <= 0 then return; end if;
  select * into a from public.agendamentos where id = c.agendamento_id;
  v_liq := round(v_bruto * 0.85, 2);
  v_tipo := case when c.status <> 'paga' then 'cancelamento' when a.status = 'nao_compareceu' then 'ausencia_aluno' else 'treino' end;
  insert into public.carteira_lancamentos (personal_id, tipo, valor, bruto, taxa, agendamento_id, cota_id, descricao)
  values (a.personal_id, v_tipo, v_liq, v_bruto, v_bruto - v_liq, a.id, c.id,
          case v_tipo when 'treino' then 'Treino concluído' when 'ausencia_aluno' then 'Aluno não compareceu'
                      else 'Cancelamento em cima da hora' end)
  on conflict (cota_id) do nothing;
end $$;

create or replace function interno.registrar_ocorrencia(p_personal uuid, p_ag uuid, p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ocorrencias_personal (personal_id, agendamento_id, tipo) values (p_personal, p_ag, p_tipo);
  if (select count(*) from public.ocorrencias_personal o
       where o.personal_id = p_personal and o.criado_em > now() - interval '30 days') >= 3 then
    update public.personal_trainers
       set suspenso_ate = greatest(coalesce(suspenso_ate, now()), now() + interval '7 days'),
           disponivel = false, sinal_verde_ativo = false
     where id = p_personal;
  end if;
end $$;

-- R$ 10 de crédito para cada pessoa com parte paga e ativa (falha do personal). Chame antes de encerrar o treino.
create or replace function interno.creditar_pagadores(p_ag uuid, p_motivo text) returns void
language sql security definer set search_path = '' as $$
  insert into public.creditos (aluno_id, valor, saldo, motivo, agendamento_id, expira_em)
  select x.pagador_id, 10, 10, p_motivo, p_ag, now() + interval '90 days'
    from (select distinct c.pagador_id from public.cotas c
           where c.agendamento_id = p_ag and c.status = 'paga' and c.pagador_id is not null) x;
$$;

-- Encerra o treino devolvendo 100% de todas as partes.
create or replace function interno.encerrar_com_reembolso(p_ag uuid, p_status text, p_motivo text) returns numeric
language plpgsql security definer set search_path = '' as $$
declare r record; v_total numeric := 0;
begin
  for r in select c.id from public.cotas c
            where c.agendamento_id = p_ag and c.status in ('aberta','reservada','paga') order by c.criado_em loop
    v_total := v_total + interno.reembolsar_cota(r.id, 1.0, p_motivo);
  end loop;
  update public.pagamentos set status = 'cancelado' where agendamento_id = p_ag and status = 'pendente';
  update public.agendamentos set status = p_status, motivo_cancelamento = p_motivo, cancelado_em = now() where id = p_ag;
  return v_total;
end $$;

-- Marca quando cada parte paga será liberada: 24 h, ou 48 h nos 5 primeiros treinos do personal.
create or replace function interno.agendar_liberacao(p_ag uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_personal uuid; v_feitos int; v_quando timestamptz;
begin
  select personal_id into v_personal from public.agendamentos where id = p_ag;
  select count(*) into v_feitos from public.agendamentos
   where personal_id = v_personal and status = 'concluido' and finalizado_em is not null and id <> p_ag;
  v_quando := now() + case when v_feitos < 5 then interval '48 hours' else interval '24 hours' end;
  update public.cotas set liberar_em = v_quando
   where agendamento_id = p_ag and status = 'paga' and liberada_em is null and liberar_em is null;
  return v_quando;
end $$;

-- Reservas cujo primeiro Pix não chegou em 30 minutos devolvem o horário ao catálogo.
create or replace function interno.expirar_reservas_vencidas() returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select a.id from public.agendamentos a
            where a.status = 'pendente_pagamento' and a.expira_em <= now() for update skip locked loop
    update public.cotas set status = 'cancelada', cancelada_em = now(), reservada_ate = null
     where agendamento_id = r.id and status in ('aberta','reservada');
    update public.pagamentos set status = 'expirado' where agendamento_id = r.id and status = 'pendente';
    update public.agendamentos set status = 'expirado', motivo_cancelamento = 'sem_pagamento', cancelado_em = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Grupo reduzido: quem não pagou sai; o treino segue com quem pagou pelo preço do novo tamanho.
create or replace function interno.aplicar_reducao(p_ag uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_m int; v_total numeric;
begin
  update public.cotas set status = 'cancelada', cancelada_em = now(), reservada_ate = null
   where agendamento_id = p_ag and tipo = 'vaga' and status in ('aberta','reservada');
  update public.pagamentos set status = 'cancelado'
   where agendamento_id = p_ag and status = 'pendente' and finalidade in ('minha_cota','cobrir');
  select count(*) into v_m from public.cotas where agendamento_id = p_ag and tipo = 'vaga' and status = 'paga';
  select coalesce(sum(valor), 0) into v_total from public.cotas where agendamento_id = p_ag and status = 'paga';
  update public.agendamentos set participantes = greatest(v_m, 1), valor = v_total, status = 'confirmado' where id = p_ag;
end $$;

-- Desfaz uma cobrança ainda não paga (o organizador trocou de "cobrir" para "reduzir", por exemplo).
create or replace function interno.desfazer_cobranca(p_pagamento uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pagamentos set status = 'cancelado' where id = p_pagamento and status = 'pendente';
  update public.cotas set status = 'cancelada', cancelada_em = now(), reservada_ate = null
   where pagamento_id = p_pagamento and status = 'reservada' and tipo = 'ajuste';
  update public.cotas set status = 'aberta', pagador_id = null, pagamento_id = null, reservada_ate = null
   where pagamento_id = p_pagamento and status = 'reservada' and tipo = 'vaga' and participante_id is null;
end $$;

create or replace function interno.pagamento_json(pg public.pagamentos) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('pagamento_id', pg.id, 'agendamento_id', pg.agendamento_id, 'finalidade', pg.finalidade,
    'valor', pg.valor, 'valor_credito', pg.valor_credito, 'valor_pix', pg.valor_pix, 'status', pg.status,
    'expira_em', pg.expira_em, 'codigo_pix', pg.codigo_pix, 'qr_code_base64', pg.qr_code_base64, 'pago', pg.status = 'pago');
$$;

create or replace function interno.cpf_valido(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare d int[]; s int; r int;
begin
  if p is null or p !~ '^[0-9]{11}$' or p ~ '^(.)\1{10}$' then return false; end if;
  d := array(select substr(p, g, 1)::int from generate_series(1, 11) g);
  s := 0; for i in 1..9 loop s := s + d[i] * (11 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  if r <> d[10] then return false; end if;
  s := 0; for i in 1..10 loop s := s + d[i] * (12 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  return r = d[11];
end $$;

create or replace function interno.mascarar_cpf(p text) returns text
language sql immutable set search_path = '' as $$
  select '***.' || substr(p, 4, 3) || '.' || substr(p, 7, 3) || '-**';
$$;

create or replace function interno.mascarar_chave(p_tipo text, p text) returns text
language sql immutable set search_path = '' as $$
  select case p_tipo
    when 'cpf' then interno.mascarar_cpf(p)
    when 'email' then left(split_part(p, '@', 1), 2) || '***@' || split_part(p, '@', 2)
    when 'telefone' then '(**) *****-' || right(p, 4)
    else left(p, 4) || '…' || right(p, 4) end;
$$;

-- Chat protegido: barra contatos e pagamentos por fora, e o código de início (que só vale no local).
create or replace function interno.filtrar_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text := lower(new.texto); v_cod text;
begin
  if t ~ '[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+' then
    raise exception 'Por segurança, não compartilhe e-mail no chat. Combine tudo por aqui.';
  end if;
  if t ~ '(https?://|www\.)' or t ~ '\m[a-z0-9-]{2,}\.(com|net|org|br|me|io|app|link|ly|gg|co|info|site|online|store|shop|bio)\M' then
    raise exception 'Links não são permitidos no chat.';
  end if;
  if regexp_replace(t, '[[:space:]().+-]', '', 'g') ~ '[0-9]{9,}' then
    raise exception 'Não compartilhe telefone, CPF ou dados bancários no chat. Pagamento por fora não tem garantia nem reembolso.';
  end if;
  if t ~ '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' then
    raise exception 'Chave Pix não pode ser enviada no chat. Pague sempre pelo app.';
  end if;
  if t ~ '(^|[[:space:]])@[a-z0-9_.]{3,}' then
    raise exception 'Não compartilhe perfis de redes sociais no chat.';
  end if;
  -- só quem vê o código (lado do aluno) é barrado, para o personal não descobrir o código pelo erro
  if not interno.e_personal_do(new.agendamento_id, new.autor_id) then
    select codigo into v_cod from interno.codigos_inicio where agendamento_id = new.agendamento_id;
    if v_cod is not null and t ~ ('(^|[^0-9])' || v_cod || '([^0-9]|$)') then
      raise exception 'O código de início é mostrado só no local do treino. Não envie pelo chat.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_filtrar_mensagem on public.mensagens;
create trigger trg_filtrar_mensagem before insert on public.mensagens
  for each row execute function interno.filtrar_mensagem();

-- ───────────────────────── quem participa ─────────────────────────
create or replace function public.eh_participante(ag uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.agendamentos a join public.personal_trainers pt on pt.id = a.personal_id
                  where a.id = ag and (a.aluno_id = (select auth.uid()) or pt.profile_id = (select auth.uid())))
      or exists (select 1 from public.cotas c
                  where c.agendamento_id = ag and c.participante_id = (select auth.uid()) and c.pago_em is not null);
$$;

-- Convidado que reservou a vaga e ainda está pagando também acompanha o treino.
create or replace function public.pode_ver_agendamento(ag uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_participante(ag) or exists (
    select 1 from public.cotas c where c.agendamento_id = ag and c.participante_id = (select auth.uid()) and c.status = 'reservada');
$$;

drop policy if exists ag_participantes_read on public.agendamentos;
create policy ag_participantes_read on public.agendamentos for select to authenticated
  using (aluno_id = (select auth.uid()) or public.pode_ver_agendamento(id));

-- Escreve no chat quem está ativo no treino: organizador, personal ou convidado com a parte paga.
create or replace function public.pode_conversar(ag uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.agendamentos a join public.personal_trainers pt on pt.id = a.personal_id
     where a.id = ag and a.status in ('aguardando_grupo','confirmado','em_andamento','concluido','nao_compareceu')
       and (a.aluno_id = (select auth.uid()) or pt.profile_id = (select auth.uid())
            or exists (select 1 from public.cotas c where c.agendamento_id = a.id
                         and c.participante_id = (select auth.uid()) and c.status = 'paga')));
$$;

drop policy if exists msg_insert on public.mensagens;
create policy msg_insert on public.mensagens for insert to authenticated with check (
  autor_id = (select auth.uid()) and public.pode_conversar(agendamento_id));

-- Avaliação passa pela função avaliar_treino (cada participante avalia uma vez).
drop policy if exists av_insert on public.avaliacoes;
revoke insert on public.avaliacoes from authenticated;

-- ───────────────────────── catálogo e agenda ─────────────────────────
create or replace function public.personais_publicos()
returns table (id uuid, profile_id uuid, nome text, avatar_url text, cref text, especialidades text[],
  preco_hora numeric, preco_pessoa_extra numeric, bio text, galeria_urls text[], disponivel boolean,
  mensagem_disponibilidade text, latitude numeric, longitude numeric, bairro text, sinal_verde_ativo boolean,
  sinal_verde_local text, sinal_verde_ate timestamptz, rating numeric, total_avaliacoes integer, treinos_concluidos integer)
language sql stable security definer set search_path = '' as $$
  select pt.id, pt.profile_id, p.nome, coalesce(p.avatar_url, ''), pt.cref, pt.especialidades,
         pt.preco_hora, pt.preco_pessoa_extra, coalesce(pt.bio, ''), pt.galeria_urls, pt.disponivel,
         coalesce(pt.mensagem_disponibilidade, ''), pt.latitude, pt.longitude, pt.bairro,
         pt.sinal_verde_ativo and (pt.sinal_verde_ate is null or pt.sinal_verde_ate > now()),
         pt.sinal_verde_local, pt.sinal_verde_ate,
         coalesce((select round(avg(v.nota), 1) from public.avaliacoes v where v.personal_id = pt.id), 0),
         (select count(*)::int from public.avaliacoes v where v.personal_id = pt.id),
         (select count(*)::int from public.agendamentos g where g.personal_id = pt.id and g.status = 'concluido')
    from public.personal_trainers pt
    join public.profiles p on p.id = pt.profile_id
   where (select auth.uid()) is not null
     and pt.cref_validado
     and public.contrato_aceito(pt.profile_id, 'contrato-personal')
     and (pt.suspenso_ate is null or pt.suspenso_ate <= now())
     and not interno.bloqueado_entre((select auth.uid()), pt.profile_id);
$$;

drop function if exists public.horarios_ocupados(uuid, timestamptz, timestamptz);
create or replace function public.horarios_ocupados(p_personal uuid, p_de timestamptz, p_ate timestamptz)
returns table (inicio timestamptz, fim timestamptz) language sql stable security definer set search_path = '' as $$
  select a.inicio, a.fim from public.agendamentos a
   where a.personal_id = p_personal and a.fim > p_de and a.inicio < p_ate
     and a.status in ('pendente_pagamento','aguardando_grupo','confirmado','em_andamento','concluido','nao_compareceu')
     and (a.status <> 'pendente_pagamento' or a.expira_em > now());
$$;

-- ───────────────────────── reserva ─────────────────────────
create or replace function public.criar_agendamento(
  p_personal uuid, p_inicio timestamptz, p_participantes integer, p_local_tipo text, p_local_nome text,
  p_lat numeric, p_lng numeric, p_modo_pagamento text default 'organizador') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  pt public.personal_trainers%rowtype;
  n int := least(greatest(coalesce(p_participantes, 1), 1), 4);
  v_modo text := case when p_modo_pagamento = 'individual' and least(greatest(coalesce(p_participantes, 1), 1), 4) > 1
                      then 'individual' else 'organizador' end;
  v_inicio timestamptz := date_trunc('minute', p_inicio);
  v_valor numeric; v_parte numeric; v_id uuid; v_nome text := nullif(btrim(p_local_nome), '');
begin
  if uid is null then raise exception 'Faça login para agendar.'; end if;
  if not exists (select 1 from public.profiles where id = uid and role = 'aluno') then raise exception 'Apenas alunos podem agendar.'; end if;
  if not exists (select 1 from auth.users where id = uid and phone_confirmed_at is not null) then
    raise exception 'Confirme seu telefone por SMS para agendar.'; end if;
  if not interno.parq_valido(uid) then raise exception 'Responda o questionário de saúde (PAR-Q) antes de agendar.'; end if;
  if p_local_tipo not in ('academia','parque','domicilio') then raise exception 'Escolha onde será o treino.'; end if;
  if p_lat is null or p_lng is null or abs(p_lat) > 90 or abs(p_lng) > 180 then raise exception 'Ponto de encontro inválido.'; end if;
  if p_local_tipo = 'domicilio' and coalesce(char_length(v_nome), 0) < 6 then raise exception 'Informe o endereço do treino.'; end if;
  if v_inicio < now() + interval '30 minutes' then raise exception 'Escolha um horário com pelo menos 30 minutos de antecedência.'; end if;
  if v_inicio > now() + interval '60 days' then raise exception 'Agende com até 60 dias de antecedência.'; end if;
  if v_modo = 'individual' and v_inicio < now() + interval '90 minutes' then
    raise exception 'Para cada pessoa pagar a sua parte, agende com pelo menos 1h30 de antecedência.'; end if;
  select * into pt from public.personal_trainers where id = p_personal;
  if not found or not pt.cref_validado or (pt.suspenso_ate is not null and pt.suspenso_ate > now()) then
    raise exception 'Este personal não está disponível para agendamentos.'; end if;
  if pt.profile_id = uid then raise exception 'Você não pode agendar consigo mesmo.'; end if;
  if interno.bloqueado_entre(uid, pt.profile_id) then raise exception 'Não é possível agendar com este personal.'; end if;
  perform interno.expirar_reservas_vencidas();
  v_valor := pt.preco_hora + pt.preco_pessoa_extra * (n - 1);
  begin
    insert into public.agendamentos (aluno_id, personal_id, inicio, fim, valor, preco_base, preco_extra, participantes,
      local_tipo, local_nome, ponto_latitude, ponto_longitude, expira_em, modo_pagamento, grupo_ate, convite_token)
    values (uid, p_personal, v_inicio, v_inicio + interval '1 hour', v_valor, pt.preco_hora, pt.preco_pessoa_extra, n,
      p_local_tipo,
      case when p_local_tipo = 'domicilio' then 'Endereço do aluno' else v_nome end,
      -- em casa, o ponto público fica aproximado (~1 km) até o pagamento
      case when p_local_tipo = 'domicilio' then round(p_lat, 2) else p_lat end,
      case when p_local_tipo = 'domicilio' then round(p_lng, 2) else p_lng end,
      now() + interval '30 minutes', v_modo,
      case when v_modo = 'individual' then least(now() + interval '2 hours', v_inicio - interval '1 hour') end,
      case when v_modo = 'individual' then interno.novo_convite() end)
    returning id into v_id;
  exception when exclusion_violation or unique_violation then
    raise exception 'Esse horário acabou de ser reservado. Escolha outro.'; end;
  insert into interno.locais_privados (agendamento_id, local_nome, latitude, longitude) values (v_id, v_nome, p_lat, p_lng);
  insert into interno.codigos_inicio (agendamento_id, codigo) values (v_id, interno.novo_codigo());
  if v_modo = 'organizador' then
    insert into public.cotas (agendamento_id, numero, participante_id, pagador_id, valor, status, reservada_ate)
    values (v_id, 1, uid, uid, v_valor, 'reservada', now() + interval '30 minutes');
  else
    v_parte := trunc(v_valor / n, 2);
    insert into public.cotas (agendamento_id, numero, participante_id, pagador_id, valor, status, reservada_ate)
    values (v_id, 1, uid, uid, v_valor - v_parte * (n - 1), 'reservada', now() + interval '30 minutes');
    insert into public.cotas (agendamento_id, numero, valor, status)
    select v_id, g, v_parte, 'aberta' from generate_series(2, n) g;
  end if;
  return v_id;
end $$;

-- ───────────────────────── convite (aula em grupo) ─────────────────────────
create or replace function public.ver_convite(p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_pprof uuid; v_abertas int; v_parte numeric; v_minha jsonb;
begin
  if uid is null then raise exception 'Entre na sua conta para ver o convite.'; end if;
  select * into a from public.agendamentos where convite_token = interno.so_convite(p_codigo);
  if not found then raise exception 'Convite não encontrado. Confira o código.'; end if;
  select profile_id into v_pprof from public.personal_trainers where id = a.personal_id;
  select count(*) into v_abertas from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'aberta';
  select min(valor) into v_parte from public.cotas where agendamento_id = a.id and tipo = 'vaga' and numero > 1;
  select jsonb_build_object('id', c.id, 'status', c.status, 'valor', c.valor, 'reservada_ate', c.reservada_ate) into v_minha
    from public.cotas c where c.agendamento_id = a.id and c.participante_id = uid and c.status in ('reservada','paga') limit 1;
  return jsonb_build_object(
    'agendamento_id', a.id, 'codigo', a.convite_token, 'status', a.status, 'inicio', a.inicio, 'fim', a.fim,
    'local_tipo', a.local_tipo,
    'local_nome', case when a.local_tipo = 'domicilio' then 'Casa do organizador (endereço liberado após o pagamento)' else a.local_nome end,
    'organizador', (select split_part(nome, ' ', 1) from public.profiles where id = a.aluno_id),
    'sou_organizador', a.aluno_id = uid, 'sou_personal', v_pprof = uid,
    'personal', (select jsonb_build_object('id', t.id, 'nome', p.nome, 'avatar_url', coalesce(p.avatar_url, ''),
                   'rating', coalesce((select round(avg(v.nota), 1) from public.avaliacoes v where v.personal_id = t.id), 0),
                   'total_avaliacoes', (select count(*) from public.avaliacoes v where v.personal_id = t.id))
                   from public.personal_trainers t join public.profiles p on p.id = t.profile_id where t.id = a.personal_id),
    'participantes', a.participantes, 'vagas_abertas', v_abertas, 'valor_por_pessoa', v_parte, 'valor_total', a.valor,
    'grupo_ate', a.grupo_ate, 'minha_cota', v_minha,
    'aberto', a.status = 'aguardando_grupo' and a.grupo_ate > now() and v_abertas > 0);
end $$;

create or replace function public.entrar_no_grupo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; c public.cotas%rowtype; v_pprof uuid;
begin
  if uid is null then raise exception 'Entre na sua conta para participar.'; end if;
  select * into a from public.agendamentos where convite_token = interno.so_convite(p_codigo) for update;
  if not found then raise exception 'Convite não encontrado. Confira o código.'; end if;
  select profile_id into v_pprof from public.personal_trainers where id = a.personal_id;
  if v_pprof = uid then raise exception 'Você é o personal deste treino.'; end if;
  if a.aluno_id = uid then raise exception 'Você é o organizador deste treino.'; end if;
  select * into c from public.cotas where agendamento_id = a.id and participante_id = uid and status in ('reservada','paga') limit 1;
  if found then
    return jsonb_build_object('agendamento_id', a.id, 'cota_id', c.id, 'status', c.status, 'valor', c.valor, 'reservada_ate', c.reservada_ate);
  end if;
  if a.status <> 'aguardando_grupo' or a.grupo_ate <= now() then raise exception 'Este convite não está mais aberto.'; end if;
  if not exists (select 1 from public.profiles where id = uid and role = 'aluno') then raise exception 'Entre com uma conta de aluno para participar.'; end if;
  if not exists (select 1 from auth.users where id = uid and phone_confirmed_at is not null) then
    raise exception 'Confirme seu telefone por SMS para participar.'; end if;
  if not public.contrato_aceito(uid, 'contrato-aluno') then raise exception 'Aceite o Contrato de Uso do Aluno para participar.'; end if;
  if not interno.parq_valido(uid) then raise exception 'Responda o questionário de saúde (PAR-Q) antes de participar.'; end if;
  if interno.bloqueado_entre(uid, v_pprof) or interno.bloqueado_entre(uid, a.aluno_id) then
    raise exception 'Não é possível participar deste treino.'; end if;
  select * into c from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'aberta'
   order by numero limit 1 for update;
  if not found then raise exception 'As vagas deste treino já foram preenchidas.'; end if;
  update public.cotas set status = 'reservada', participante_id = uid, pagador_id = uid,
         reservada_ate = least(now() + interval '30 minutes', a.grupo_ate)
   where id = c.id returning * into c;
  return jsonb_build_object('agendamento_id', a.id, 'cota_id', c.id, 'status', c.status, 'valor', c.valor, 'reservada_ate', c.reservada_ate);
end $$;

-- ───────────────────────── pagamento ─────────────────────────
-- Monta a cobrança de quem está pagando. A Edge Function criar-cobranca gera o Pix com valor_pix.
create or replace function public.preparar_pagamento(p_agendamento uuid, p_finalidade text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid()); a public.agendamentos%rowtype; pg public.pagamentos%rowtype;
  v_fin text; v_ids uuid[]; v_valor numeric; v_exp timestamptz; v_cred numeric; v_m int; v_d numeric; v_aj uuid; r record;
begin
  if uid is null then raise exception 'Entre na sua conta.'; end if;
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;

  if p_finalidade in ('cobrir','reduzir') then
    if a.aluno_id <> uid then raise exception 'Só o organizador pode fechar o grupo.'; end if;
    if a.status <> 'aguardando_grupo' then raise exception 'O grupo não está mais aguardando pagamentos.'; end if;
    v_fin := p_finalidade;
  elsif a.aluno_id = uid and a.status = 'pendente_pagamento' then
    v_fin := 'reserva';
  else
    v_fin := 'minha_cota';
  end if;

  -- reaproveita a cobrança aberta da mesma finalidade; desfaz a outra opção do organizador
  select * into pg from public.pagamentos where agendamento_id = a.id and pagador_id = uid and finalidade = v_fin
     and status = 'pendente' and expira_em > now() order by criado_em desc limit 1;
  if found then return interno.pagamento_json(pg); end if;
  if v_fin in ('cobrir','reduzir') then
    for r in select g.id from public.pagamentos g where g.agendamento_id = a.id and g.pagador_id = uid
                and g.status = 'pendente' and g.finalidade in ('cobrir','reduzir') loop
      perform interno.desfazer_cobranca(r.id);
    end loop;
  end if;

  if v_fin = 'reserva' then
    if a.expira_em <= now() then raise exception 'O tempo para pagar acabou. Faça uma nova reserva.'; end if;
    select array_agg(id), sum(valor) into v_ids, v_valor from public.cotas
     where agendamento_id = a.id and pagador_id = uid and status = 'reservada';
    v_exp := a.expira_em;
  elsif v_fin = 'minha_cota' then
    if a.status <> 'aguardando_grupo' then raise exception 'Este treino não está mais recebendo pagamentos.'; end if;
    select array_agg(id), sum(valor), min(reservada_ate) into v_ids, v_valor, v_exp from public.cotas
     where agendamento_id = a.id and participante_id = uid and status = 'reservada' and reservada_ate > now();
    if v_ids is null then raise exception 'Sua vaga não está mais reservada. Abra o convite de novo.'; end if;
  elsif v_fin = 'cobrir' then
    update public.cotas set status = 'reservada', pagador_id = uid, reservada_ate = now() + interval '30 minutes'
     where agendamento_id = a.id and tipo = 'vaga'
       and (status = 'aberta' or (status = 'reservada' and participante_id is null and pagador_id = uid));
    select array_agg(id), sum(valor) into v_ids, v_valor from public.cotas
     where agendamento_id = a.id and pagador_id = uid and status = 'reservada' and participante_id is null and tipo = 'vaga';
    if v_ids is null then raise exception 'Não há vagas em aberto para cobrir agora.'; end if;
    v_exp := now() + interval '30 minutes';
  else
    select count(*) into v_m from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'paga';
    if v_m = 0 then raise exception 'Pague a sua parte antes de reduzir o grupo.'; end if;
    v_d := a.preco_base + a.preco_extra * (v_m - 1)
           - coalesce((select sum(valor) from public.cotas where agendamento_id = a.id and status = 'paga'), 0);
    if v_d <= 0 then
      perform interno.aplicar_reducao(a.id);
      return jsonb_build_object('pago', true, 'valor', 0, 'valor_pix', 0, 'valor_credito', 0, 'finalidade', 'reduzir', 'agendamento_id', a.id);
    end if;
    insert into public.cotas (agendamento_id, tipo, participante_id, pagador_id, valor, status, reservada_ate)
    values (a.id, 'ajuste', uid, uid, v_d, 'reservada', now() + interval '30 minutes') returning id into v_aj;
    v_ids := array[v_aj]; v_valor := v_d; v_exp := now() + interval '30 minutes';
  end if;
  if v_ids is null or coalesce(v_valor, 0) <= 0 then raise exception 'Não há nada a pagar neste treino.'; end if;

  v_cred := least(interno.saldo_creditos(uid), v_valor);
  insert into public.pagamentos (agendamento_id, pagador_id, finalidade, valor, valor_credito, expira_em)
  values (a.id, uid, v_fin, v_valor, v_cred, v_exp) returning * into pg;
  update public.cotas set pagamento_id = pg.id where id = any(v_ids);
  if pg.valor_pix = 0 then
    perform public.confirmar_pagamento(pg.id, 0);
    select * into pg from public.pagamentos where id = pg.id;
  end if;
  return interno.pagamento_json(pg);
end $$;

-- Chamado pelo webhook (service role) quando o Pix é aprovado. Idempotente.
create or replace function public.confirmar_pagamento(p_pagamento uuid, p_valor_pago numeric default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ag uuid; a public.agendamentos%rowtype; pg public.pagamentos%rowtype; v_aceito numeric := 0; v_abertas int;
  v_cred numeric := 0; v_recebido numeric; v_m int; v_outros numeric; v_devido numeric; v_aj public.cotas%rowtype;
begin
  select agendamento_id into v_ag from public.pagamentos where id = p_pagamento;
  if v_ag is null then raise exception 'pagamento não encontrado'; end if;
  select * into a from public.agendamentos where id = v_ag for update;   -- ordem das travas: treino, depois pagamento
  select * into pg from public.pagamentos where id = p_pagamento for update;
  if pg.status = 'pago' then return 'ja_confirmado'; end if;
  if p_valor_pago is not null and abs(p_valor_pago - pg.valor_pix) > 0.01 then raise exception 'valor divergente'; end if;
  update public.pagamentos set status = 'pago', pago_em = now() where id = pg.id;
  if pg.valor_credito > 0 then v_cred := interno.consumir_creditos(pg.pagador_id, pg.valor_credito); end if;
  v_recebido := pg.valor_pix + v_cred;   -- o que de fato entrou (Pix + crédito usado)

  if a.status in ('pendente_pagamento','aguardando_grupo') then
    with ok as (
      update public.cotas set status = 'paga', pago_em = now(), reservada_ate = null
       where pagamento_id = pg.id and status = 'reservada' returning valor)
    select coalesce(sum(valor), 0) into v_aceito from ok;
  end if;

  -- o que chegou tarde (reserva vencida, vaga reduzida, treino cancelado) volta para quem pagou
  if v_aceito = 0 then
    perform interno.devolver(pg.id, null, v_recebido, 'pagamento_fora_do_prazo');
    return 'devolvido';
  end if;
  if v_aceito < v_recebido then
    perform interno.devolver(pg.id, null, v_recebido - v_aceito, 'pagamento_fora_do_prazo');
  end if;

  if pg.finalidade = 'reduzir' then
    -- se alguém pagou a própria parte enquanto o organizador pagava o ajuste, o ajuste devido diminui
    select * into v_aj from public.cotas where pagamento_id = pg.id and tipo = 'ajuste' and status = 'paga' limit 1;
    select count(*) into v_m from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'paga';
    select coalesce(sum(valor), 0) into v_outros from public.cotas
     where agendamento_id = a.id and status = 'paga' and id <> v_aj.id;
    v_devido := greatest(a.preco_base + a.preco_extra * (greatest(v_m, 1) - 1) - v_outros, 0);
    if v_aj.id is not null and v_devido < v_aj.valor then
      if v_devido = 0 then
        perform interno.reembolsar_cota(v_aj.id, 1.0, 'ajuste_desnecessario');
      else
        update public.cotas set valor = v_devido, reembolso = v_aj.valor - v_devido where id = v_aj.id;
        perform interno.devolver(pg.id, v_aj.id, v_aj.valor - v_devido, 'ajuste_recalculado');
      end if;
    end if;
    perform interno.aplicar_reducao(a.id);
  elsif a.modo_pagamento = 'organizador' then
    update public.agendamentos set status = 'confirmado' where id = a.id;
  else
    select count(*) into v_abertas from public.cotas
     where agendamento_id = a.id and tipo = 'vaga' and status in ('aberta','reservada');
    update public.agendamentos set status = case when v_abertas = 0 then 'confirmado' else 'aguardando_grupo' end where id = a.id;
  end if;
  return 'confirmado';
end $$;

-- ───────────────────────── no dia do treino ─────────────────────────
create or replace function interno.conferir_local(p_ag uuid, p_lat numeric, p_lng numeric, p_acao text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare lp interno.locais_privados%rowtype; v_dist int;
begin
  if p_lat is null or p_lng is null then raise exception 'Ative a localização para %.', p_acao; end if;
  select * into lp from interno.locais_privados where agendamento_id = p_ag;
  if not found then raise exception 'Ponto do treino não encontrado.'; end if;
  v_dist := round(public.distancia_m(p_lat, p_lng, lp.latitude, lp.longitude));
  if v_dist > 50 then
    raise exception 'Você está a % m do ponto combinado. Chegue a até 50 m para %.', v_dist, p_acao;
  end if;
end $$;

-- "Cheguei": registra a chegada no local (prova de presença em caso de falta da outra parte).
create or replace function public.fazer_checkin(p_agendamento uuid, p_lat numeric, p_lng numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_personal boolean;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  v_personal := interno.e_personal_do(a.id, uid);
  if not v_personal and not interno.participante_pago(a.id, uid) then raise exception 'Sem permissão.'; end if;
  if a.status not in ('confirmado','em_andamento') then raise exception 'O treino não está confirmado.'; end if;
  if now() < a.inicio - interval '30 minutes' then raise exception 'O check-in abre 30 minutos antes do treino.'; end if;
  if now() > a.fim then raise exception 'O horário deste treino já terminou.'; end if;
  perform interno.conferir_local(a.id, p_lat, p_lng, 'fazer o check-in');
  if v_personal then update public.agendamentos set checkin_personal_em = coalesce(checkin_personal_em, now()) where id = a.id;
  else update public.agendamentos set checkin_aluno_em = coalesce(checkin_aluno_em, now()) where id = a.id; end if;
end $$;

-- O aluno vê o código só no local, de 30 min antes até o fim do horário. Também registra a chegada dele.
create or replace function public.meu_codigo(p_agendamento uuid, p_lat numeric, p_lng numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_cod text;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if not interno.participante_pago(a.id, uid) then raise exception 'O código é mostrado a quem pagou o treino.'; end if;
  if a.status = 'em_andamento' then raise exception 'O treino já começou.'; end if;
  if a.status <> 'confirmado' then raise exception 'O treino não está confirmado.'; end if;
  if now() < a.inicio - interval '30 minutes' then raise exception 'O código aparece 30 minutos antes do treino, no local.'; end if;
  if now() > a.fim then raise exception 'O horário deste treino já terminou.'; end if;
  perform interno.conferir_local(a.id, p_lat, p_lng, 'ver o código');
  update public.agendamentos set checkin_aluno_em = coalesce(checkin_aluno_em, now()) where id = a.id;
  select codigo into v_cod from interno.codigos_inicio where agendamento_id = a.id;
  return v_cod;
end $$;

-- O personal digita o código no local para iniciar. Erros contam (por isso devolve, em vez de lançar erro).
create or replace function public.iniciar_treino(p_agendamento uuid, p_codigo text, p_lat numeric, p_lng numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; k interno.codigos_inicio%rowtype; v_t int;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if not interno.e_personal_do(a.id, uid) then raise exception 'Só o personal do treino pode iniciar.'; end if;
  if a.status = 'em_andamento' then return jsonb_build_object('ok', true, 'iniciado_em', a.iniciado_em); end if;
  if a.status <> 'confirmado' then raise exception 'O treino não está confirmado.'; end if;
  if now() < a.inicio - interval '30 minutes' then raise exception 'O treino pode começar a partir de 30 minutos antes do horário.'; end if;
  if now() > a.fim then raise exception 'O horário deste treino já terminou.'; end if;
  perform interno.conferir_local(a.id, p_lat, p_lng, 'iniciar o treino');
  select * into k from interno.codigos_inicio where agendamento_id = a.id for update;
  if k.bloqueado_ate is not null and k.bloqueado_ate > now() then
    return jsonb_build_object('ok', false, 'restantes', 0, 'bloqueado_ate', k.bloqueado_ate);
  end if;
  if regexp_replace(coalesce(p_codigo, ''), '[^0-9]', '', 'g') <> k.codigo then
    v_t := k.tentativas + 1;
    if v_t >= 5 then
      update interno.codigos_inicio set tentativas = 0, bloqueado_ate = now() + interval '10 minutes' where agendamento_id = a.id;
      return jsonb_build_object('ok', false, 'restantes', 0, 'bloqueado_ate', now() + interval '10 minutes');
    end if;
    update interno.codigos_inicio set tentativas = v_t, bloqueado_ate = null where agendamento_id = a.id;
    return jsonb_build_object('ok', false, 'restantes', 5 - v_t);
  end if;
  update interno.codigos_inicio set tentativas = 0, bloqueado_ate = null where agendamento_id = a.id;
  update public.agendamentos set status = 'em_andamento', iniciado_em = now(),
         checkin_personal_em = coalesce(checkin_personal_em, now()) where id = a.id;
  return jsonb_build_object('ok', true, 'iniciado_em', now());
end $$;

create or replace function public.finalizar_treino(p_agendamento uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_quando timestamptz;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if not interno.e_personal_do(a.id, uid) then raise exception 'Quem finaliza o treino é o personal.'; end if;
  if a.status <> 'em_andamento' then raise exception 'O treino não está em andamento.'; end if;
  update public.agendamentos set status = 'concluido', finalizado_em = now() where id = a.id;
  v_quando := interno.agendar_liberacao(a.id);
  return jsonb_build_object('status', 'concluido', 'liberar_em', v_quando);
end $$;

-- Ausência: o aluno registra que o personal não veio, ou o personal registra que o aluno não veio.
-- Os dois precisam estar no ponto combinado, depois dos 15 min de tolerância.
create or replace function public.registrar_ausencia(p_agendamento uuid, p_lat numeric, p_lng numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_personal boolean; v_total numeric;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  v_personal := interno.e_personal_do(a.id, uid);
  if not v_personal and not interno.participante_pago(a.id, uid) then raise exception 'Sem permissão.'; end if;
  if a.status <> 'confirmado' then raise exception 'A ausência só pode ser registrada antes de o treino começar.'; end if;
  if now() < a.inicio + interval '15 minutes' then raise exception 'Aguarde os 15 minutos de tolerância depois do horário marcado.'; end if;
  if now() > a.fim + interval '2 hours' then raise exception 'O prazo para registrar a ausência terminou.'; end if;
  perform interno.conferir_local(a.id, p_lat, p_lng, 'registrar a ausência');
  if v_personal then
    if a.checkin_aluno_em is not null then
      raise exception 'O aluno registrou chegada às %. Peça o código de início a ele.', to_char(a.checkin_aluno_em at time zone 'America/Sao_Paulo', 'HH24:MI');
    end if;
    update public.agendamentos set status = 'nao_compareceu', finalizado_em = now(),
           checkin_personal_em = coalesce(checkin_personal_em, now()) where id = a.id;
    return jsonb_build_object('status', 'nao_compareceu', 'liberar_em', interno.agendar_liberacao(a.id));
  end if;
  if a.checkin_personal_em is not null then
    raise exception 'O personal registrou chegada às %. Fale com ele pelo chat.', to_char(a.checkin_personal_em at time zone 'America/Sao_Paulo', 'HH24:MI');
  end if;
  update public.agendamentos set checkin_aluno_em = coalesce(checkin_aluno_em, now()) where id = a.id;
  perform interno.creditar_pagadores(a.id, 'personal_ausente');
  v_total := interno.encerrar_com_reembolso(a.id, 'cancelado_personal', 'personal_ausente');
  perform interno.registrar_ocorrencia(a.personal_id, a.id, 'ausencia');
  return jsonb_build_object('status', 'cancelado_personal', 'reembolso', v_total, 'credito', 10);
end $$;

-- ───────────────────────── depois do treino ─────────────────────────
-- Quem pagou confirma que o treino aconteceu: a sua parte é liberada ao personal na hora.
create or replace function public.confirmar_treino(p_agendamento uuid, p_nota integer default null, p_comentario text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; r record; n int := 0;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if interno.e_personal_do(a.id, uid) then raise exception 'Quem confirma é o aluno.'; end if;
  if a.status not in ('concluido','nao_compareceu') then raise exception 'Você poderá confirmar depois que o personal finalizar o treino.'; end if;
  for r in select c.id from public.cotas c
            where c.agendamento_id = a.id and c.pagador_id = uid and c.status = 'paga'
              and c.liberada_em is null and c.contestada_em is null loop
    update public.cotas set confirmada_em = now() where id = r.id;
    perform interno.liberar_cota(r.id);
    n := n + 1;
  end loop;
  if p_nota is not null and a.status = 'concluido'
     and not exists (select 1 from public.avaliacoes v where v.agendamento_id = a.id and v.aluno_id = uid) then
    perform public.avaliar_treino(a.id, p_nota, p_comentario);
  end if;
  if n = 0 and p_nota is null then raise exception 'Não há pagamento seu aguardando confirmação.'; end if;
  return jsonb_build_object('liberadas', n);
end $$;

create or replace function public.avaliar_treino(p_agendamento uuid, p_nota integer, p_comentario text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_ok boolean;
begin
  select * into a from public.agendamentos where id = p_agendamento;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if a.status <> 'concluido' then raise exception 'Só é possível avaliar treinos concluídos.'; end if;
  if interno.e_personal_do(a.id, uid) then raise exception 'O personal não avalia o próprio treino.'; end if;
  if not (a.aluno_id = uid or exists (select 1 from public.cotas c where c.agendamento_id = a.id and c.participante_id = uid and c.pago_em is not null)) then
    raise exception 'Só quem participou pode avaliar.'; end if;
  if p_nota is null or p_nota < 1 or p_nota > 5 then raise exception 'Dê uma nota de 1 a 5.'; end if;
  insert into public.avaliacoes (aluno_id, personal_id, agendamento_id, nota, comentario)
  values (uid, a.personal_id, a.id, p_nota, nullif(left(btrim(coalesce(p_comentario, '')), 500), ''))
  on conflict (agendamento_id, aluno_id) do nothing returning true into v_ok;
  if v_ok is null then raise exception 'Você já avaliou este treino.'; end if;
end $$;

-- Contestação dentro da janela: congela a parte de quem contestou até o suporte decidir.
create or replace function public.contestar_treino(p_agendamento uuid, p_motivo text, p_descricao text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_min int; v_abusos int; v_congela boolean := true; v_id uuid;
begin
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if a.status not in ('concluido','nao_compareceu') then raise exception 'A contestação é aberta depois que o treino termina.'; end if;
  if p_motivo not in ('nao_aconteceu','incompleto','conduta','cobranca','outro') then raise exception 'Escolha um motivo.'; end if;
  if not exists (select 1 from public.cotas c where c.agendamento_id = a.id and c.pagador_id = uid and c.status = 'paga' and c.liberada_em is null) then
    raise exception 'O prazo para contestar terminou ou o pagamento já foi liberado. Fale com o suporte.'; end if;
  if exists (select 1 from public.contestacoes where agendamento_id = a.id and autor_id = uid) then
    raise exception 'Você já abriu uma contestação para este treino.'; end if;

  -- o código de início prova que o encontro aconteceu
  v_min := floor(extract(epoch from (coalesce(a.finalizado_em, now()) - a.iniciado_em)) / 60);
  if p_motivo = 'nao_aconteceu' and a.iniciado_em is not null and v_min >= 45 then
    insert into public.contestacoes (agendamento_id, autor_id, motivo, descricao, status, congela, resposta, resolvido_em)
    values (a.id, uid, p_motivo, left(p_descricao, 1000), 'rejeitada_auto', false,
            format('O código de início foi digitado no local e o treino durou %s minutos.', v_min), now())
    returning id into v_id;
    return jsonb_build_object('id', v_id, 'status', 'rejeitada_auto', 'congela', false,
      'mensagem', format('O código de início foi digitado no local e o treino durou %s minutos. Se algo deu errado, escolha outro motivo ou fale com o suporte.', v_min));
  end if;

  select count(*) into v_abusos from public.contestacoes
   where autor_id = uid and status in ('improcedente','rejeitada_auto') and criado_em > now() - interval '90 days';
  if v_abusos >= 3 then v_congela := false; end if;
  insert into public.contestacoes (agendamento_id, autor_id, motivo, descricao, congela)
  values (a.id, uid, p_motivo, left(p_descricao, 1000), v_congela) returning id into v_id;
  if v_congela then
    update public.cotas set contestada_em = now()
     where agendamento_id = a.id and pagador_id = uid and status = 'paga' and liberada_em is null;
  end if;
  return jsonb_build_object('id', v_id, 'status', 'aberta', 'congela', v_congela);
end $$;

-- ───────────────────────── cancelamento ─────────────────────────
create or replace function public.cancelar_agendamento(p_agendamento uuid, p_motivo text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_pct numeric; v_meu numeric := 0; v_total numeric;
  r record; v_pagou boolean; v_ativas int;
begin
  if uid is null then raise exception 'Entre na sua conta.'; end if;
  select * into a from public.agendamentos where id = p_agendamento for update;
  if not found then raise exception 'Treino não encontrado.'; end if;
  if a.status not in ('pendente_pagamento','aguardando_grupo','confirmado') then
    raise exception 'Este treino não pode mais ser cancelado.'; end if;

  if interno.e_personal_do(a.id, uid) then
    v_pagou := exists (select 1 from public.cotas where agendamento_id = a.id and status = 'paga');
    if v_pagou and a.inicio - now() < interval '24 hours' then
      perform interno.creditar_pagadores(a.id, 'cancelamento_personal');
      perform interno.registrar_ocorrencia(a.personal_id, a.id, 'cancelamento_tardio');
    end if;
    v_total := interno.encerrar_com_reembolso(a.id, 'cancelado_personal', 'cancelado_pelo_personal');
    return jsonb_build_object('status', 'cancelado_personal', 'reembolso', v_total, 'pct', 1);
  end if;

  if a.aluno_id = uid and (a.status in ('pendente_pagamento','aguardando_grupo') or a.modo_pagamento = 'organizador'
                           or a.local_tipo = 'domicilio') then
    -- organizador: cancela o treino inteiro. Antes de o grupo fechar, todos recebem 100%.
    v_pct := case when a.status = 'confirmado' then interno.pct_reembolso_aluno(a.inicio) else 1.0 end;
    for r in select c.id, c.pagador_id from public.cotas c
              where c.agendamento_id = a.id and c.status in ('aberta','reservada','paga') loop
      if r.pagador_id = uid then
        v_meu := v_meu + interno.reembolsar_cota(r.id, v_pct, 'cancelado_pelo_aluno');
      else
        perform interno.reembolsar_cota(r.id, 1.0, 'cancelado_pelo_organizador');
      end if;
      perform interno.liberar_cota(r.id);   -- a parte retida, se houver, vai para o personal
    end loop;
    update public.pagamentos set status = 'cancelado' where agendamento_id = a.id and status = 'pendente';
    update public.agendamentos set status = 'cancelado_aluno', cancelado_em = now(),
           motivo_cancelamento = coalesce(nullif(left(btrim(coalesce(p_motivo, '')), 120), ''), 'cancelado_pelo_aluno')
     where id = a.id;
    return jsonb_build_object('status', 'cancelado_aluno', 'reembolso', v_meu, 'pct', v_pct);
  end if;

  -- participante de grupo com pagamento individual: cancela só a própria parte
  if not exists (select 1 from public.cotas where agendamento_id = a.id and pagador_id = uid and status in ('reservada','paga')) then
    raise exception 'Você não tem participação ativa neste treino.'; end if;
  v_pct := case when a.status = 'confirmado' then interno.pct_reembolso_aluno(a.inicio) else 1.0 end;
  for r in select c.id, c.numero, c.valor, c.tipo, c.status from public.cotas c
            where c.agendamento_id = a.id and c.pagador_id = uid and c.status in ('reservada','paga') loop
    if r.status = 'reservada' then
      update public.cotas set status = 'aberta', participante_id = null, pagador_id = null, pagamento_id = null, reservada_ate = null
       where id = r.id;
    else
      v_meu := v_meu + interno.reembolsar_cota(r.id, v_pct, 'cancelado_pelo_aluno');
      perform interno.liberar_cota(r.id);
      if a.status = 'aguardando_grupo' and r.tipo = 'vaga' then
        insert into public.cotas (agendamento_id, numero, valor, status) values (a.id, r.numero, r.valor, 'aberta');
      end if;
    end if;
  end loop;
  update public.pagamentos set status = 'cancelado' where agendamento_id = a.id and pagador_id = uid and status = 'pendente';
  select count(*) into v_ativas from public.cotas where agendamento_id = a.id and status = 'paga';
  if v_ativas = 0 and a.status = 'confirmado' then
    update public.agendamentos set status = 'cancelado_aluno', motivo_cancelamento = 'todos_cancelaram', cancelado_em = now() where id = a.id;
  end if;
  return jsonb_build_object('status', (select status from public.agendamentos where id = a.id), 'reembolso', v_meu, 'pct', v_pct);
end $$;

-- ───────────────────────── leitura para o app ─────────────────────────
create or replace function public.meus_agendamentos()
returns table (
  id uuid, aluno_id uuid, personal_id uuid, personal_profile_id uuid,
  inicio timestamptz, fim timestamptz, valor numeric, participantes integer, status text,
  local_tipo text, local_nome text, ponto_latitude numeric, ponto_longitude numeric, endereco_liberado boolean,
  checkin_aluno_em timestamptz, checkin_personal_em timestamptz, iniciado_em timestamptz, finalizado_em timestamptz,
  expira_em timestamptz, created_at timestamptz, atualizado_em timestamptz,
  aluno_nome text, personal_nome text, personal_avatar text,
  modo_pagamento text, grupo_ate timestamptz, convite_token text, papel text,
  vagas_pagas integer, valor_por_pessoa numeric, meu_valor numeric, meu_reembolso numeric, minha_parte text,
  repasse numeric, liberar_em timestamptz, liberado boolean, confirmado boolean, contestacao text,
  avaliado boolean, motivo_cancelamento text, nomes text[])
language sql stable security definer set search_path = '' as $$
  with eu as (select (select auth.uid()) as uid),
  base as (
    select a.*, pt.profile_id as pt_profile, eu.uid,
           case when pt.profile_id = eu.uid then 'personal' when a.aluno_id = eu.uid then 'organizador' else 'convidado' end as papel
      from public.agendamentos a
      join public.personal_trainers pt on pt.id = a.personal_id
      cross join eu
     where eu.uid is not null
       and (a.aluno_id = eu.uid or pt.profile_id = eu.uid or exists (
             select 1 from public.cotas c where c.agendamento_id = a.id and c.participante_id = eu.uid and c.status <> 'aberta'))
  )
  select b.id, b.aluno_id, b.personal_id, b.pt_profile, b.inicio, b.fim, b.valor, b.participantes, b.status,
         b.local_tipo,
         case when lib.ok then coalesce(lp.local_nome, b.local_nome) else b.local_nome end,
         case when lib.ok then coalesce(lp.latitude, b.ponto_latitude) else b.ponto_latitude end,
         case when lib.ok then coalesce(lp.longitude, b.ponto_longitude) else b.ponto_longitude end,
         lib.ok,
         b.checkin_aluno_em, b.checkin_personal_em, b.iniciado_em, b.finalizado_em, b.expira_em, b.created_at, b.atualizado_em,
         al.nome, pp.nome, coalesce(pp.avatar_url, ''),
         b.modo_pagamento, b.grupo_ate, case when b.papel = 'organizador' then b.convite_token end, b.papel,
         k.vagas_pagas, round(b.valor / b.participantes, 2), k.meu_valor, k.meu_reembolso, k.minha_parte,
         k.repasse, k.liberar_em, k.liberado, k.confirmado,
         (select ct.status from public.contestacoes ct
           where ct.agendamento_id = b.id and (b.papel = 'personal' or ct.autor_id = b.uid)
           order by (ct.status = 'aberta') desc, ct.criado_em desc limit 1),
         exists (select 1 from public.avaliacoes v where v.agendamento_id = b.id and v.aluno_id = b.uid),
         b.motivo_cancelamento, k.nomes
    from base b
    join public.profiles al on al.id = b.aluno_id
    join public.profiles pp on pp.id = b.pt_profile
    left join interno.locais_privados lp on lp.agendamento_id = b.id
    cross join lateral (
      select b.local_tipo <> 'domicilio'
          or b.papel = 'organizador'
          or (b.papel = 'personal' and b.status in ('confirmado','em_andamento','concluido','nao_compareceu'))
          or (b.papel = 'convidado' and b.status in ('aguardando_grupo','confirmado','em_andamento','concluido','nao_compareceu')
              and exists (select 1 from public.cotas c where c.agendamento_id = b.id and c.participante_id = b.uid and c.status = 'paga')) as ok
    ) lib
    cross join lateral (
      select
        case when b.modo_pagamento = 'organizador'
             then case when bool_or(c.status = 'paga') then b.participantes else 0 end
             else (count(*) filter (where c.tipo = 'vaga' and c.status = 'paga'))::int end as vagas_pagas,
        coalesce(sum(c.valor) filter (where c.pagador_id = b.uid and (c.pago_em is not null or c.status = 'reservada')), 0) as meu_valor,
        coalesce(sum(c.reembolso) filter (where c.pagador_id = b.uid), 0) as meu_reembolso,
        (array_agg(c.status order by (c.participante_id = b.uid) desc nulls last, c.criado_em desc) filter (where c.tipo = 'vaga' and (c.participante_id = b.uid or c.pagador_id = b.uid)))[1] as minha_parte,
        round(coalesce(sum(case when c.status = 'paga' then c.valor when c.pago_em is not null then coalesce(c.retido, 0) else 0 end), 0) * 0.85, 2) as repasse,
        min(c.liberar_em) filter (where c.status = 'paga' and c.liberada_em is null and (b.papel = 'personal' or c.pagador_id = b.uid)) as liberar_em,
        coalesce(bool_and(c.liberada_em is not null) filter (where c.status = 'paga' and (b.papel = 'personal' or c.pagador_id = b.uid)), false) as liberado,
        coalesce(bool_or(c.confirmada_em is not null) filter (where c.pagador_id = b.uid), false) as confirmado,
        coalesce(array_agg(coalesce(split_part(pc.nome, ' ', 1), 'Convidado') order by c.numero)
                 filter (where c.tipo = 'vaga' and c.status = 'paga'), '{}') as nomes
        from public.cotas c left join public.profiles pc on pc.id = c.participante_id
       where c.agendamento_id = b.id
    ) k;
$$;

-- Tudo o que a tela de detalhe precisa além do resumo: vagas do grupo, pagamentos, reembolsos,
-- contestação, liberação, código (personal) e PAR-Q dos participantes (personal).
create or replace function public.detalhe_agendamento(p_agendamento uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_papel text; v_pprof uuid; v_m int; v_red numeric;
begin
  select * into a from public.agendamentos where id = p_agendamento;
  if not found then raise exception 'Treino não encontrado.'; end if;
  select profile_id into v_pprof from public.personal_trainers where id = a.personal_id;
  v_papel := case when v_pprof = uid then 'personal' when a.aluno_id = uid then 'organizador'
                  when exists (select 1 from public.cotas c where c.agendamento_id = a.id and c.participante_id = uid and c.status <> 'aberta')
                  then 'convidado' end;
  if v_papel is null then raise exception 'Sem permissão.'; end if;
  select count(*) into v_m from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'paga';
  v_red := greatest(a.preco_base + a.preco_extra * (greatest(v_m, 1) - 1)
                    - coalesce((select sum(valor) from public.cotas where agendamento_id = a.id and status = 'paga'), 0), 0);
  return jsonb_build_object(
    'papel', v_papel,
    'vagas', coalesce((
      select jsonb_agg(jsonb_build_object('numero', c.numero, 'status', c.status, 'valor', c.valor,
               'nome', case when c.participante_id is not null then split_part(p.nome, ' ', 1) when c.status = 'aberta' then null else 'Convidado' end,
               'sou_eu', coalesce(c.participante_id = uid, false), 'organizador', coalesce(c.participante_id = a.aluno_id, false),
               'reservada_ate', c.reservada_ate) order by c.numero)
        from public.cotas c left join public.profiles p on p.id = c.participante_id
       where c.agendamento_id = a.id and c.tipo = 'vaga' and c.status in ('aberta','reservada','paga')), '[]'::jsonb),
    'valor_cobrir', case when v_papel = 'organizador' and a.status = 'aguardando_grupo' then
      (select coalesce(sum(valor), 0) from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'aberta') end,
    'valor_reduzir', case when v_papel = 'organizador' and a.status = 'aguardando_grupo' then v_red end,
    'pagando_agora', (select count(*) from public.cotas where agendamento_id = a.id and tipo = 'vaga' and status = 'reservada'
                        and participante_id is not null and participante_id <> a.aluno_id),
    'meus_pagamentos', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'finalidade', g.finalidade, 'valor', g.valor, 'valor_credito', g.valor_credito,
               'valor_pix', g.valor_pix, 'status', g.status, 'pago_em', g.pago_em, 'expira_em', g.expira_em) order by g.criado_em)
        from public.pagamentos g where g.agendamento_id = a.id and g.pagador_id = uid and g.status in ('pendente','pago')), '[]'::jsonb),
    'meus_reembolsos', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'valor', r.valor, 'valor_credito', r.valor_credito, 'status', r.status,
               'motivo', r.motivo, 'criado_em', r.criado_em, 'concluido_em', r.concluido_em) order by r.criado_em)
        from public.reembolsos r where r.agendamento_id = a.id and r.beneficiario_id = uid), '[]'::jsonb),
    'credito', case when v_papel <> 'personal' then interno.saldo_creditos(uid) else 0 end,
    'minha_contestacao', (select jsonb_build_object('motivo', ct.motivo, 'status', ct.status, 'criado_em', ct.criado_em,
                            'resposta', ct.resposta, 'congela', ct.congela)
                            from public.contestacoes ct where ct.agendamento_id = a.id and ct.autor_id = uid),
    'contestacoes_abertas', case when v_papel = 'personal'
      then (select count(*) from public.contestacoes ct where ct.agendamento_id = a.id and ct.status = 'aberta') else 0 end,
    'liberacao', (select jsonb_build_object(
                    'liberar_em', min(c.liberar_em) filter (where c.liberada_em is null),
                    'liberado', coalesce(bool_and(c.liberada_em is not null), false),
                    'confirmado', coalesce(bool_or(c.confirmada_em is not null), false),
                    'congelado', coalesce(bool_or(c.contestada_em is not null and c.liberada_em is null), false),
                    'valor', coalesce(sum(c.valor), 0))
                    from public.cotas c where c.agendamento_id = a.id and c.status = 'paga'
                     and (v_papel = 'personal' or c.pagador_id = uid)),
    'codigo', case when v_papel = 'personal' then (
      select jsonb_build_object('bloqueado_ate', case when k.bloqueado_ate > now() then k.bloqueado_ate end, 'restantes', 5 - k.tentativas)
        from interno.codigos_inicio k where k.agendamento_id = a.id) end,
    'parq', case when v_papel = 'personal' and a.status in ('aguardando_grupo','confirmado','em_andamento','concluido','nao_compareceu') then
      coalesce((
        select jsonb_agg(jsonb_build_object('nome', split_part(p.nome, ' ', 1), 'respondido', s.aluno_id is not null,
                 'alguma_sim', coalesce(s.alguma_sim, false), 'liberacao_medica', coalesce(s.liberacao_medica, false),
                 'observacoes', s.observacoes, 'valido_ate', s.valido_ate))
          from (select distinct c.participante_id from public.cotas c
                 where c.agendamento_id = a.id and c.participante_id is not null and c.status = 'paga') x
          join public.profiles p on p.id = x.participante_id
          left join public.saude_parq s on s.aluno_id = x.participante_id), '[]'::jsonb) end,
    'pct_cancelamento', case when v_papel <> 'personal' then interno.pct_reembolso_aluno(a.inicio) end
  );
end $$;

-- ───────────────────────── carteira do personal ─────────────────────────
create or replace function public.minha_carteira() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); pid uuid; v_ini_mes timestamptz;
begin
  select id into pid from public.personal_trainers where profile_id = uid;
  if pid is null then raise exception 'A carteira é do personal.'; end if;
  v_ini_mes := (date_trunc('month', now() at time zone 'America/Sao_Paulo')) at time zone 'America/Sao_Paulo';
  return jsonb_build_object(
    'disponivel', coalesce((select sum(valor) from public.carteira_lancamentos where personal_id = pid), 0),
    'em_garantia', coalesce((select round(sum(c.valor) * 0.85, 2) from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                              where a.personal_id = pid and c.status = 'paga' and c.liberar_em is null and c.liberada_em is null), 0),
    'a_liberar', coalesce((select round(sum(c.valor) * 0.85, 2) from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                            where a.personal_id = pid and c.status = 'paga' and c.liberar_em is not null and c.liberada_em is null
                              and c.contestada_em is null), 0),
    'em_analise', coalesce((select round(sum(c.valor) * 0.85, 2) from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                             where a.personal_id = pid and c.status = 'paga' and c.liberada_em is null and c.contestada_em is not null), 0),
    'proxima_liberacao', (select min(c.liberar_em) from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                           where a.personal_id = pid and c.status = 'paga' and c.liberada_em is null and c.contestada_em is null),
    'recebido_mes', coalesce((select sum(valor) from public.carteira_lancamentos
                               where personal_id = pid and tipo in ('treino','cancelamento','ausencia_aluno','ajuste') and criado_em >= v_ini_mes), 0),
    'treinos_mes', (select count(*) from public.agendamentos where personal_id = pid and status = 'concluido' and inicio >= v_ini_mes),
    'liberacao_horas', case when (select count(*) from public.agendamentos where personal_id = pid and status = 'concluido') < 5 then 48 else 24 end,
    'a_receber', coalesce((
      select jsonb_agg(x order by x.liberar_em nulls last, x.inicio) from (
        select a.id as agendamento_id, a.inicio, a.status, al.nome as aluno_nome, round(sum(c.valor) * 0.85, 2) as valor,
               min(c.liberar_em) as liberar_em, bool_or(c.contestada_em is not null) as em_analise
          from public.cotas c join public.agendamentos a on a.id = c.agendamento_id join public.profiles al on al.id = a.aluno_id
         where a.personal_id = pid and c.status = 'paga' and c.liberada_em is null
         group by a.id, a.inicio, a.status, al.nome order by min(c.liberar_em) nulls last, a.inicio limit 30) x), '[]'::jsonb),
    'lancamentos', coalesce((
      select jsonb_agg(l order by l.criado_em desc) from (
        select cl.id, cl.tipo, cl.valor, cl.bruto, cl.taxa, cl.agendamento_id, cl.descricao, cl.criado_em
          from public.carteira_lancamentos cl where cl.personal_id = pid order by cl.criado_em desc limit 60) l), '[]'::jsonb),
    'saques', coalesce((
      select jsonb_agg(s order by s.solicitado_em desc) from (
        select sq.id, sq.valor, sq.status, sq.chave_pix_mascarada, sq.solicitado_em, sq.processado_em
          from public.saques sq where sq.personal_id = pid order by sq.solicitado_em desc limit 20) s), '[]'::jsonb),
    'recebimento', (select jsonb_build_object('titular', d.titular, 'cpf', interno.mascarar_cpf(d.cpf), 'chave_tipo', d.chave_tipo,
                      'chave', interno.mascarar_chave(d.chave_tipo, d.chave))
                      from interno.dados_recebimento d where d.personal_id = pid)
  );
end $$;

create or replace function public.salvar_dados_recebimento(p_titular text, p_cpf text, p_chave_tipo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); pid uuid; v_cpf text := regexp_replace(coalesce(p_cpf, ''), '[^0-9]', '', 'g');
  v_chave text := btrim(coalesce(p_chave, '')); v_titular text := btrim(coalesce(p_titular, ''));
begin
  select id into pid from public.personal_trainers where profile_id = uid;
  if pid is null then raise exception 'Apenas personais cadastram dados de recebimento.'; end if;
  if char_length(v_titular) < 5 or v_titular !~ ' ' then raise exception 'Informe o nome completo do titular.'; end if;
  if not interno.cpf_valido(v_cpf) then raise exception 'CPF inválido.'; end if;
  if p_chave_tipo = 'cpf' then
    v_chave := regexp_replace(v_chave, '[^0-9]', '', 'g');
    if v_chave <> v_cpf then raise exception 'A chave CPF precisa ser o CPF do titular.'; end if;
  elsif p_chave_tipo = 'email' then
    v_chave := lower(v_chave);
    if v_chave !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then raise exception 'E-mail da chave Pix inválido.'; end if;
  elsif p_chave_tipo = 'telefone' then
    v_chave := regexp_replace(v_chave, '[^0-9]', '', 'g');
    if v_chave ~ '^55[0-9]{10,11}$' then v_chave := substr(v_chave, 3); end if;
    if v_chave !~ '^[1-9]{2}9?[0-9]{8}$' then raise exception 'Telefone da chave Pix inválido.'; end if;
    v_chave := '+55' || v_chave;
  elsif p_chave_tipo = 'aleatoria' then
    v_chave := lower(v_chave);
    if v_chave !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Chave aleatória inválida.'; end if;
  else
    raise exception 'Escolha o tipo da chave Pix.';
  end if;
  insert into interno.dados_recebimento (personal_id, titular, cpf, chave_tipo, chave, atualizado_em)
  values (pid, v_titular, v_cpf, p_chave_tipo, v_chave, now())
  on conflict (personal_id) do update set titular = excluded.titular, cpf = excluded.cpf, chave_tipo = excluded.chave_tipo,
    chave = excluded.chave, atualizado_em = now();
  return jsonb_build_object('titular', v_titular, 'cpf', interno.mascarar_cpf(v_cpf), 'chave_tipo', p_chave_tipo,
                            'chave', interno.mascarar_chave(p_chave_tipo, v_chave));
end $$;

create or replace function public.solicitar_saque(p_valor numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); pid uuid; d interno.dados_recebimento%rowtype; v_saldo numeric; v_valor numeric := round(p_valor, 2); v_id uuid;
begin
  select id into pid from public.personal_trainers where profile_id = uid for update;
  if pid is null then raise exception 'Apenas personais fazem saques.'; end if;
  select * into d from interno.dados_recebimento where personal_id = pid;
  if not found then raise exception 'Cadastre seus dados de recebimento antes do primeiro saque.'; end if;
  if v_valor is null or v_valor < 20 then raise exception 'O saque mínimo é de R$ 20,00.'; end if;
  select coalesce(sum(valor), 0) into v_saldo from public.carteira_lancamentos where personal_id = pid;
  if v_valor > v_saldo then raise exception 'Saldo disponível insuficiente.'; end if;
  insert into public.saques (personal_id, valor, chave_pix_mascarada)
  values (pid, v_valor, interno.mascarar_chave(d.chave_tipo, d.chave)) returning id into v_id;
  insert into public.carteira_lancamentos (personal_id, tipo, valor, saque_id, descricao)
  values (pid, 'saque', -v_valor, v_id, 'Saque via Pix');
  return jsonb_build_object('id', v_id, 'valor', v_valor, 'status', 'solicitado', 'saldo', v_saldo - v_valor);
end $$;

-- ───────────────────────── créditos do aluno ─────────────────────────
create or replace function public.meus_creditos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'saldo', interno.saldo_creditos((select auth.uid())),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('valor', c.valor, 'saldo', c.saldo, 'motivo', c.motivo,
                         'expira_em', c.expira_em, 'criado_em', c.criado_em) order by c.criado_em desc)
                         from public.creditos c where c.aluno_id = (select auth.uid())), '[]'::jsonb));
$$;

-- ───────────────────────── PAR-Q ─────────────────────────
create or replace function public.salvar_parq(p_respostas boolean[], p_observacoes text default null,
  p_liberacao_medica boolean default false, p_consentimento boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); v_alguma boolean;
begin
  if not exists (select 1 from public.profiles where id = uid and role = 'aluno') then raise exception 'O questionário é do aluno.'; end if;
  if coalesce(array_length(p_respostas, 1), 0) <> 7 or array_position(p_respostas, null) is not null then
    raise exception 'Responda as 7 perguntas.'; end if;
  if not coalesce(p_consentimento, false) then raise exception 'Autorize o uso das respostas para continuar.'; end if;
  v_alguma := true = any(p_respostas);
  insert into public.saude_parq (aluno_id, respostas, liberacao_medica, observacoes, consentido_em, valido_ate, atualizado_em)
  values (uid, p_respostas, v_alguma and coalesce(p_liberacao_medica, false), nullif(left(btrim(coalesce(p_observacoes, '')), 500), ''),
          now(), now() + interval '12 months', now())
  on conflict (aluno_id) do update set respostas = excluded.respostas, liberacao_medica = excluded.liberacao_medica,
    observacoes = excluded.observacoes, consentido_em = excluded.consentido_em, valido_ate = excluded.valido_ate, atualizado_em = now();
  return public.meu_parq();
end $$;

create or replace function public.meu_parq() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('respondido', true, 'respostas', s.respostas, 'alguma_sim', s.alguma_sim,
           'liberacao_medica', s.liberacao_medica, 'observacoes', s.observacoes, 'valido_ate', s.valido_ate,
           'valido', s.valido_ate > now() and (not s.alguma_sim or s.liberacao_medica), 'atualizado_em', s.atualizado_em)
           from public.saude_parq s where s.aluno_id = (select auth.uid())),
         jsonb_build_object('respondido', false, 'valido', false));
$$;

-- ───────────────────────── bloqueio e denúncia ─────────────────────────
create or replace function public.bloquear_usuario(p_usuario uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Entre na sua conta.'; end if;
  if p_usuario is null or p_usuario = uid then raise exception 'Usuário inválido.'; end if;
  if not exists (select 1 from public.profiles where id = p_usuario) then raise exception 'Usuário não encontrado.'; end if;
  insert into public.bloqueios (autor_id, bloqueado_id) values (uid, p_usuario) on conflict do nothing;
end $$;

create or replace function public.desbloquear_usuario(p_usuario uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.bloqueios where autor_id = (select auth.uid()) and bloqueado_id = p_usuario;
$$;

create or replace function public.meus_bloqueios()
returns table (usuario_id uuid, nome text, avatar_url text, criado_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.bloqueado_id, p.nome, coalesce(p.avatar_url, ''), b.criado_em
    from public.bloqueios b join public.profiles p on p.id = b.bloqueado_id
   where b.autor_id = (select auth.uid()) order by b.criado_em desc;
$$;

-- Denúncia de um treino (contra a outra parte) ou de um perfil de personal. Pode bloquear junto.
create or replace function public.denunciar(p_agendamento uuid, p_motivo text, p_descricao text default null,
  p_bloquear boolean default false, p_denunciado uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); a public.agendamentos%rowtype; v_alvo uuid; v_pprof uuid;
begin
  if uid is null then raise exception 'Entre na sua conta.'; end if;
  if coalesce(btrim(p_motivo), '') = '' then raise exception 'Escolha um motivo.'; end if;
  if p_agendamento is not null then
    select * into a from public.agendamentos where id = p_agendamento;
    if not found or not public.eh_participante(a.id) then raise exception 'Sem permissão.'; end if;
    select profile_id into v_pprof from public.personal_trainers where id = a.personal_id;
    v_alvo := case when v_pprof = uid then coalesce(p_denunciado, a.aluno_id) else v_pprof end;
    if v_pprof = uid and p_denunciado is not null and not exists (
         select 1 from public.cotas c where c.agendamento_id = a.id and c.participante_id = p_denunciado) and p_denunciado <> a.aluno_id then
      raise exception 'Esta pessoa não participa do treino.'; end if;
  else
    v_alvo := p_denunciado;
    if not exists (select 1 from public.personal_trainers where profile_id = v_alvo) then raise exception 'Perfil não encontrado.'; end if;
  end if;
  if v_alvo = uid then raise exception 'Você não pode denunciar a si mesmo.'; end if;
  insert into public.denuncias (agendamento_id, autor_id, denunciado_id, motivo, descricao)
  values (p_agendamento, uid, v_alvo, left(btrim(p_motivo), 80), nullif(left(btrim(coalesce(p_descricao, '')), 1000), ''));
  if coalesce(p_bloquear, false) then
    insert into public.bloqueios (autor_id, bloqueado_id) values (uid, v_alvo) on conflict do nothing;
  end if;
end $$;

-- ───────────────────────── servidor (service role) ─────────────────────────
create or replace function public.usar_nonce(p_nonce text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  delete from interno.cron_nonces where nonce = p_nonce and expira_em > now() returning true into ok;
  return coalesce(ok, false);
end $$;

create or replace function public.reivindicar_reembolsos(p_limite integer default 20, p_agendamento uuid default null)
returns table (id uuid, valor numeric, gateway_id text, tentativas smallint)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with alvo as (
    select r.id from public.reembolsos r
     where r.status = 'pendente' and r.proximo_em <= now() and r.valor > 0
       and (p_agendamento is null or r.agendamento_id = p_agendamento)
     order by r.criado_em limit greatest(coalesce(p_limite, 20), 1) for update skip locked)
  update public.reembolsos r set status = 'processando', processando_desde = now(), tentativas = r.tentativas + 1
    from alvo where r.id = alvo.id
  returning r.id, r.valor, (select p.gateway_id from public.pagamentos p where p.id = r.pagamento_id), r.tentativas;
end $$;

create or replace function public.concluir_reembolso(p_id uuid, p_ok boolean, p_gateway_refund_id text default null, p_erro text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_ok then
    update public.reembolsos set status = 'concluido', concluido_em = now(), gateway_refund_id = p_gateway_refund_id,
           erro = null, processando_desde = null where id = p_id;
  else
    update public.reembolsos set
      status = case when tentativas >= 6 then 'falhou' else 'pendente' end,
      proximo_em = now() + make_interval(mins => least((power(2, tentativas) * 5)::int, 720)),
      erro = left(p_erro, 500), processando_desde = null
     where id = p_id;
  end if;
end $$;

-- Decisão do suporte sobre uma contestação.
create or replace function public.resolver_contestacao(p_contestacao uuid, p_procedente boolean, p_resposta text) returns void
language plpgsql security definer set search_path = '' as $$
declare ct public.contestacoes%rowtype; r record;
begin
  select * into ct from public.contestacoes where id = p_contestacao;
  if not found then raise exception 'contestação não encontrada'; end if;
  perform 1 from public.agendamentos where id = ct.agendamento_id for update;
  select * into ct from public.contestacoes where id = p_contestacao for update;
  if ct.status <> 'aberta' then raise exception 'contestação já resolvida'; end if;
  if p_procedente then
    for r in select c.id from public.cotas c where c.agendamento_id = ct.agendamento_id and c.pagador_id = ct.autor_id
                and c.status = 'paga' and c.liberada_em is null loop
      perform interno.reembolsar_cota(r.id, 1.0, 'contestacao_procedente');
    end loop;
  else
    update public.cotas set contestada_em = null
     where agendamento_id = ct.agendamento_id and pagador_id = ct.autor_id and liberada_em is null;
    for r in select c.id from public.cotas c where c.agendamento_id = ct.agendamento_id and c.pagador_id = ct.autor_id
                and c.status = 'paga' and c.liberada_em is null loop
      perform interno.liberar_cota(r.id);
    end loop;
  end if;
  update public.contestacoes set status = case when p_procedente then 'procedente' else 'improcedente' end,
         resposta = p_resposta, resolvido_em = now() where id = ct.id;
end $$;

create or replace function public.marcar_saque(p_saque uuid, p_pago boolean, p_observacao text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.saques%rowtype;
begin
  select * into s from public.saques where id = p_saque for update;
  if not found or s.status <> 'solicitado' then raise exception 'saque não encontrado ou já processado'; end if;
  update public.saques set status = case when p_pago then 'pago' else 'recusado' end, processado_em = now(), observacao = p_observacao
   where id = s.id;
  if not p_pago then
    insert into public.carteira_lancamentos (personal_id, tipo, valor, saque_id, descricao)
    values (s.personal_id, 'saque_devolvido', s.valor, s.id, 'Saque não concluído: valor devolvido');
  end if;
end $$;

-- ───────────────────────── rotina (a cada minuto) ─────────────────────────
create or replace function interno.rotina_pagamentos() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; g record; k record; v jsonb := '{}'::jsonb; n int := 0;
begin
  -- 1) reservas sem o primeiro Pix
  v := v || jsonb_build_object('expiradas', interno.expirar_reservas_vencidas());

  -- 2) vagas reservadas que não foram pagas voltam a ficar livres; ajustes não pagos caem
  for r in select distinct c.agendamento_id from public.cotas c
            where c.status = 'reservada' and c.reservada_ate <= now() loop
    perform 1 from public.agendamentos where id = r.agendamento_id and status = 'aguardando_grupo' for update skip locked;
    if found then
      update public.cotas set status = 'aberta', participante_id = null, pagador_id = null, pagamento_id = null, reservada_ate = null
       where agendamento_id = r.agendamento_id and tipo = 'vaga' and status = 'reservada' and reservada_ate <= now();
      update public.cotas set status = 'cancelada', cancelada_em = now(), reservada_ate = null
       where agendamento_id = r.agendamento_id and tipo = 'ajuste' and status = 'reservada' and reservada_ate <= now();
    end if;
  end loop;
  update public.pagamentos set status = 'expirado' where status = 'pendente' and expira_em <= now();

  -- 3) grupo que não fechou no prazo (com tolerância para um Pix do organizador já gerado)
  for r in select a.id from public.agendamentos a
            where a.status = 'aguardando_grupo' and a.grupo_ate <= now()
              and not exists (select 1 from public.pagamentos pq where pq.agendamento_id = a.id and pq.status = 'pendente'
                                 and pq.finalidade in ('cobrir','reduzir') and pq.expira_em > now())
            for update of a skip locked loop
    perform interno.encerrar_com_reembolso(r.id, 'expirado', 'grupo_incompleto');
    n := n + 1;
  end loop;
  v := v || jsonb_build_object('grupos_encerrados', n); n := 0;

  -- 4) em andamento sem finalização: conclui 30 min depois do fim
  for r in select a.id from public.agendamentos a
            where a.status = 'em_andamento' and a.fim + interval '30 minutes' <= now() for update skip locked loop
    update public.agendamentos set status = 'concluido', finalizado_em = now() where id = r.id;
    perform interno.agendar_liberacao(r.id);
    n := n + 1;
  end loop;
  v := v || jsonb_build_object('concluidos', n); n := 0;

  -- 5) confirmado que ninguém iniciou: decide 2 h depois do fim, pelas chegadas registradas
  for r in select a.id, a.checkin_aluno_em, a.checkin_personal_em from public.agendamentos a
            where a.status = 'confirmado' and a.fim + interval '2 hours' <= now() for update skip locked loop
    if r.checkin_personal_em is not null and r.checkin_aluno_em is not null then
      update public.agendamentos set status = 'concluido', finalizado_em = now() where id = r.id;
      perform interno.agendar_liberacao(r.id);
    elsif r.checkin_personal_em is not null then
      update public.agendamentos set status = 'nao_compareceu', finalizado_em = now() where id = r.id;
      perform interno.agendar_liberacao(r.id);
    else
      perform interno.encerrar_com_reembolso(r.id, 'nao_realizado', 'nao_iniciado');
    end if;
    n := n + 1;
  end loop;
  v := v || jsonb_build_object('resolvidos', n); n := 0;

  -- 6) liberação automática para a carteira
  for g in select distinct c.agendamento_id from public.cotas c
            where c.status = 'paga' and c.liberada_em is null and c.liberar_em <= now() and c.contestada_em is null loop
    perform 1 from public.agendamentos where id = g.agendamento_id for update skip locked;
    if found then
      for k in select c.id from public.cotas c
                where c.agendamento_id = g.agendamento_id and c.status = 'paga' and c.liberada_em is null
                  and c.liberar_em <= now() and c.contestada_em is null loop
        perform interno.liberar_cota(k.id);
        n := n + 1;
      end loop;
    end if;
  end loop;
  return v || jsonb_build_object('liberadas', n);
end $$;

-- Aciona a Edge Function que estorna os Pix (autenticada por um nonce de uso único).
create or replace function interno.disparar_reembolsos() returns void
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_nonce text;
begin
  update public.reembolsos set status = 'pendente', processando_desde = null
   where status = 'processando' and processando_desde < now() - interval '10 minutes';
  if not exists (select 1 from public.reembolsos where status = 'pendente' and proximo_em <= now() and valor > 0) then return; end if;
  select valor into v_url from interno.config where chave = 'functions_url';
  if v_url is null then return; end if;
  delete from interno.cron_nonces where expira_em < now();
  v_nonce := encode(extensions.gen_random_bytes(24), 'hex');
  insert into interno.cron_nonces (nonce, expira_em) values (v_nonce, now() + interval '5 minutes');
  perform net.http_post(
    url := v_url || '/processar-reembolsos',
    body := jsonb_build_object('origem', 'cron'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-pp-nonce', v_nonce),
    timeout_milliseconds := 15000);
end $$;

-- ───────────────────────── cadastro ─────────────────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r text := coalesce(m->>'role','aluno'); v_preco numeric;
begin
  if r not in ('aluno','personal') then r := 'aluno'; end if;
  insert into profiles (id, role, nome, telefone, data_nascimento, nome_emergencia, telefone_emergencia)
  values (new.id, r, coalesce(nullif(m->>'nome',''), 'Usuário'), m->>'telefone',
          nullif(m->>'data_nascimento','')::date, m->>'nome_emergencia', m->>'telefone_emergencia');
  if r = 'personal' then
    v_preco := least(greatest(coalesce(nullif(m->>'preco_hora','')::numeric, 100), 30), 1000);
    insert into personal_trainers (profile_id, cref, especialidades, preco_hora, preco_pessoa_extra, bio)
    values (new.id, coalesce(m->>'cref',''),
            coalesce(array(select jsonb_array_elements_text(m->'especialidades')), '{}'),
            v_preco, round(v_preco * 0.5), m->>'bio');
  end if;
  return new;
end $$;

-- ───────────────────────── LGPD ─────────────────────────
create or replace function public.exportar_meus_dados() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); pid uuid;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  select id into pid from public.personal_trainers where profile_id = uid;
  return jsonb_build_object(
    'exportado_em', now(),
    'conta', (select jsonb_build_object('id', u.id, 'email', u.email, 'criada_em', u.created_at) from auth.users u where u.id = uid),
    'perfil', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'personal', (select to_jsonb(t) from public.personal_trainers t where t.profile_id = uid),
    'agendamentos', coalesce((select jsonb_agg(to_jsonb(a)) from public.agendamentos a
                               where a.aluno_id = uid or a.personal_id = pid
                                  or a.id in (select c.agendamento_id from public.cotas c where c.participante_id = uid or c.pagador_id = uid)), '[]'),
    'partes', coalesce((select jsonb_agg(to_jsonb(c)) from public.cotas c where c.participante_id = uid or c.pagador_id = uid), '[]'),
    'pagamentos', coalesce((select jsonb_agg(to_jsonb(g) - 'qr_code_base64') from public.pagamentos g where g.pagador_id = uid), '[]'),
    'reembolsos', coalesce((select jsonb_agg(to_jsonb(r)) from public.reembolsos r where r.beneficiario_id = uid), '[]'),
    'creditos', coalesce((select jsonb_agg(to_jsonb(c)) from public.creditos c where c.aluno_id = uid), '[]'),
    'carteira', coalesce((select jsonb_agg(to_jsonb(l)) from public.carteira_lancamentos l where l.personal_id = pid), '[]'),
    'saques', coalesce((select jsonb_agg(to_jsonb(s)) from public.saques s where s.personal_id = pid), '[]'),
    'dados_recebimento', (select to_jsonb(d) from interno.dados_recebimento d where d.personal_id = pid),
    'contestacoes', coalesce((select jsonb_agg(to_jsonb(ct)) from public.contestacoes ct where ct.autor_id = uid), '[]'),
    'ocorrencias', coalesce((select jsonb_agg(to_jsonb(o)) from public.ocorrencias_personal o where o.personal_id = pid), '[]'),
    'saude_parq', (select to_jsonb(s) from public.saude_parq s where s.aluno_id = uid),
    'avaliacoes', coalesce((select jsonb_agg(to_jsonb(v)) from public.avaliacoes v where v.aluno_id = uid or v.personal_id = pid), '[]'),
    'mensagens', coalesce((select jsonb_agg(to_jsonb(m)) from public.mensagens m where m.autor_id = uid), '[]'),
    'denuncias', coalesce((select jsonb_agg(to_jsonb(d)) from public.denuncias d where d.autor_id = uid), '[]'),
    'bloqueios', coalesce((select jsonb_agg(to_jsonb(b)) from public.bloqueios b where b.autor_id = uid), '[]'),
    'sos', coalesce((select jsonb_agg(to_jsonb(s)) from public.sos_eventos s where s.acionado_por = uid), '[]'),
    'consentimentos', coalesce((select jsonb_agg(to_jsonb(c)) from public.consentimentos c where c.user_id = uid), '[]'),
    'favoritos', coalesce((select jsonb_agg(to_jsonb(f)) from public.favoritos f where f.aluno_id = uid), '[]')
  );
end $$;

create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); pid uuid;
begin
  if uid is null then raise exception 'não autenticado'; end if;
  select id into pid from public.personal_trainers where profile_id = uid;
  if exists (select 1 from public.agendamentos a where (a.aluno_id = uid or a.personal_id = pid)
               and a.status in ('pendente_pagamento','aguardando_grupo','confirmado','em_andamento'))
     or exists (select 1 from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                 where c.pagador_id = uid and c.status in ('reservada','paga')
                   and a.status in ('aguardando_grupo','confirmado','em_andamento')) then
    raise exception 'Você tem treinos em aberto. Cancele ou conclua antes de excluir a conta.';
  end if;
  if pid is not null and (
       coalesce((select sum(valor) from public.carteira_lancamentos where personal_id = pid), 0) > 0
       or exists (select 1 from public.cotas c join public.agendamentos a on a.id = c.agendamento_id
                   where a.personal_id = pid and c.status = 'paga' and c.liberada_em is null)) then
    raise exception 'Você tem valores a receber. Aguarde a liberação e faça o saque antes de excluir a conta.';
  end if;
  update public.mensagens set texto = '[mensagem removida]' where autor_id = uid;
  update public.denuncias set descricao = null where autor_id = uid;
  update public.contestacoes set descricao = null where autor_id = uid;
  delete from public.compartilhamentos where agendamento_id in (select id from public.agendamentos where aluno_id = uid or personal_id = pid);
  delete from interno.locais_privados where agendamento_id in (select id from public.agendamentos where aluno_id = uid);
  update public.sos_eventos set latitude = null, longitude = null where acionado_por = uid;
  delete from public.favoritos where aluno_id = uid or personal_id = pid;
  delete from public.saude_parq where aluno_id = uid;
  delete from public.bloqueios where autor_id = uid or bloqueado_id = uid;
  if pid is not null then
    delete from interno.dados_recebimento where personal_id = pid;
    update public.personal_trainers set bio = null, galeria_urls = '{}', disponivel = false, cref_validado = false,
      mensagem_disponibilidade = null, sinal_verde_ativo = false, sinal_verde_local = null, sinal_verde_ate = null where id = pid;
  end if;
  update public.profiles set nome = 'Usuário removido', telefone = null, avatar_url = null, data_nascimento = null,
    nome_emergencia = null, telefone_emergencia = null where id = uid;
  delete from public.consentimentos where user_id = uid;
  delete from auth.sessions where user_id = uid;
  delete from auth.refresh_tokens where user_id = uid::text;
  update auth.users set email = 'excluido-' || uid || '@removed.invalid', phone = null, encrypted_password = null,
    raw_user_meta_data = '{}'::jsonb, banned_until = 'infinity' where id = uid;
end $$;

-- ───────────────────────── permissões ─────────────────────────
alter table public.pagamentos enable row level security;
alter table public.cotas enable row level security;
alter table public.reembolsos enable row level security;
alter table public.creditos enable row level security;
alter table public.saques enable row level security;
alter table public.carteira_lancamentos enable row level security;
alter table public.contestacoes enable row level security;
alter table public.ocorrencias_personal enable row level security;
alter table public.saude_parq enable row level security;
alter table public.bloqueios enable row level security;

revoke all on public.pagamentos, public.cotas, public.reembolsos, public.creditos, public.saques, public.carteira_lancamentos,
  public.contestacoes, public.ocorrencias_personal, public.saude_parq, public.bloqueios from public, anon, authenticated;
-- quem pagou acompanha o próprio Pix; o resto é lido pelas funções acima
create policy pg_read on public.pagamentos for select to authenticated using (pagador_id = (select auth.uid()));
grant select on public.pagamentos to authenticated;
revoke maintain on all tables in schema public from anon, authenticated;

revoke all on all tables in schema interno from public, anon, authenticated;
revoke all on all functions in schema interno from public, anon, authenticated;

revoke all on function
  public.criar_agendamento(uuid, timestamptz, integer, text, text, numeric, numeric, text),
  public.ver_convite(text), public.entrar_no_grupo(text), public.preparar_pagamento(uuid, text),
  public.fazer_checkin(uuid, numeric, numeric), public.meu_codigo(uuid, numeric, numeric),
  public.iniciar_treino(uuid, text, numeric, numeric), public.finalizar_treino(uuid),
  public.registrar_ausencia(uuid, numeric, numeric), public.confirmar_treino(uuid, integer, text),
  public.avaliar_treino(uuid, integer, text), public.contestar_treino(uuid, text, text),
  public.cancelar_agendamento(uuid, text), public.meus_agendamentos(), public.detalhe_agendamento(uuid),
  public.personais_publicos(), public.horarios_ocupados(uuid, timestamptz, timestamptz),
  public.minha_carteira(), public.salvar_dados_recebimento(text, text, text, text), public.solicitar_saque(numeric),
  public.meus_creditos(), public.salvar_parq(boolean[], text, boolean, boolean), public.meu_parq(),
  public.bloquear_usuario(uuid), public.desbloquear_usuario(uuid), public.meus_bloqueios(),
  public.denunciar(uuid, text, text, boolean, uuid), public.exportar_meus_dados(), public.excluir_minha_conta(),
  public.eh_participante(uuid), public.pode_ver_agendamento(uuid), public.pode_conversar(uuid)
from public, anon;
grant execute on function
  public.criar_agendamento(uuid, timestamptz, integer, text, text, numeric, numeric, text),
  public.ver_convite(text), public.entrar_no_grupo(text), public.preparar_pagamento(uuid, text),
  public.fazer_checkin(uuid, numeric, numeric), public.meu_codigo(uuid, numeric, numeric),
  public.iniciar_treino(uuid, text, numeric, numeric), public.finalizar_treino(uuid),
  public.registrar_ausencia(uuid, numeric, numeric), public.confirmar_treino(uuid, integer, text),
  public.avaliar_treino(uuid, integer, text), public.contestar_treino(uuid, text, text),
  public.cancelar_agendamento(uuid, text), public.meus_agendamentos(), public.detalhe_agendamento(uuid),
  public.personais_publicos(), public.horarios_ocupados(uuid, timestamptz, timestamptz),
  public.minha_carteira(), public.salvar_dados_recebimento(text, text, text, text), public.solicitar_saque(numeric),
  public.meus_creditos(), public.salvar_parq(boolean[], text, boolean, boolean), public.meu_parq(),
  public.bloquear_usuario(uuid), public.desbloquear_usuario(uuid), public.meus_bloqueios(),
  public.denunciar(uuid, text, text, boolean, uuid), public.exportar_meus_dados(), public.excluir_minha_conta(),
  public.eh_participante(uuid), public.pode_ver_agendamento(uuid), public.pode_conversar(uuid)
to authenticated;

-- só o servidor (Edge Functions com service role)
revoke all on function public.confirmar_pagamento(uuid, numeric), public.usar_nonce(text),
  public.reivindicar_reembolsos(integer, uuid), public.concluir_reembolso(uuid, boolean, text, text),
  public.resolver_contestacao(uuid, boolean, text), public.marcar_saque(uuid, boolean, text),
  public.handle_new_user()
from public, anon, authenticated;
grant execute on function public.confirmar_pagamento(uuid, numeric), public.usar_nonce(text),
  public.reivindicar_reembolsos(integer, uuid), public.concluir_reembolso(uuid, boolean, text, text),
  public.resolver_contestacao(uuid, boolean, text), public.marcar_saque(uuid, boolean, text)
to service_role;

-- ───────────────────────── agendamento das rotinas ─────────────────────────
select cron.schedule('pp-rotina-pagamentos', '* * * * *', $$select interno.rotina_pagamentos()$$);
select cron.schedule('pp-processar-reembolsos', '* * * * *', $$select interno.disparar_reembolsos()$$);
