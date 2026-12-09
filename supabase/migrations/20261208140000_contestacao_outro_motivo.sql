-- Contestação: depois da recusa automática de "não aconteceu" (o código de início prova o encontro),
-- a pessoa ainda pode contestar por outro motivo, como a mensagem da recusa orienta.
-- O detalhe do treino mostra a contestação que vale (a aberta ou resolvida antes da recusa automática).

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
  -- Uma contestação por pessoa e treino. A recusa automática de "não aconteceu" não conta:
  -- a pessoa ainda pode contestar por outro motivo (treino incompleto, conduta, cobrança...).
  if exists (select 1 from public.contestacoes where agendamento_id = a.id and autor_id = uid and status <> 'rejeitada_auto') then
    raise exception 'Você já abriu uma contestação para este treino.'; end if;
  if p_motivo = 'nao_aconteceu' and exists (select 1 from public.contestacoes
       where agendamento_id = a.id and autor_id = uid and status = 'rejeitada_auto') then
    raise exception 'O código de início confirma que o treino aconteceu. Escolha outro motivo ou fale com o suporte.'; end if;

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
                            from public.contestacoes ct where ct.agendamento_id = a.id and ct.autor_id = uid
                           order by (ct.status = 'rejeitada_auto'), ct.criado_em desc limit 1),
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
