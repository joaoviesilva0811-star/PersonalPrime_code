-- Personal Prime — teste dos fluxos de pagamento protegido, grupo, código, carteira e segurança.
--
-- Roda num projeto com todas as migrações aplicadas (SQL Editor ou psql, como postgres).
-- Cria usuários de teste, percorre os fluxos e termina com um erro proposital que mostra o resultado
-- e DESFAZ tudo: nada fica gravado. Não rode dentro de uma transação que você pretenda confirmar.

create temp table res (n serial, nome text, ok boolean, info text);
create function pg_temp.chk(p_nome text, p_ok boolean, p_info text default null) returns void
language sql as $f$ insert into res (nome, ok, info) values (p_nome, coalesce(p_ok, false), p_info); $f$;
-- executa um comando e devolve a mensagem de erro (ou null); o efeito de um comando que falha é desfeito
create function pg_temp.erro(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;
-- age como um usuário logado (o que auth.uid() lê)
create function pg_temp.como(u uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), true);
end $f$;
-- gera e confirma o Pix de quem está logado
create function pg_temp.pagar(p_ag uuid) returns text language plpgsql as $f$
declare j jsonb;
begin
  j := public.preparar_pagamento(p_ag, null);
  if (j->>'pago')::boolean then return 'confirmado'; end if;
  return public.confirmar_pagamento((j->>'pagamento_id')::uuid, (j->>'valor_pix')::numeric);
end $f$;

do $t$
declare
  a_org uuid := gen_random_uuid(); a_inv uuid := gen_random_uuid(); a_out uuid := gen_random_uuid(); u_pers uuid := gen_random_uuid();
  pid uuid; lat numeric := -23.5614000; lng numeric := -46.6559000; lat2 numeric := -23.5700123; lng2 numeric := -46.6500456;
  t0 timestamptz := date_trunc('hour', now()) + interval '5 hours';
  ag uuid; ag2 uuid; ag3 uuid; d1 uuid; d2 uuid; d3 uuid; d4 uuid; e1 uuid; e2 uuid; f1 uuid; pg1 uuid; pgx uuid;
  j jsonb; t text; qtd int; cod text; tok text; ctx text; v_ok int; v_falhas int; v_lista text;
begin
  -- usuários de teste (o gatilho de cadastro cria os perfis e o personal)
  insert into auth.users (id, aud, role, email, phone, phone_confirmed_at, raw_user_meta_data, created_at, updated_at) values
    (a_org, 'authenticated', 'authenticated', 'org.teste@exemplo.invalid', '5500900000001', now(), '{"role":"aluno","nome":"Olga Organizadora"}', now(), now()),
    (a_inv, 'authenticated', 'authenticated', 'inv.teste@exemplo.invalid', '5500900000002', now(), '{"role":"aluno","nome":"Ivo Convidado"}', now(), now()),
    (a_out, 'authenticated', 'authenticated', 'out.teste@exemplo.invalid', '5500900000003', now(), '{"role":"aluno","nome":"Otto Aluno"}', now(), now()),
    (u_pers, 'authenticated', 'authenticated', 'pers.teste@exemplo.invalid', '5500900000004', now(),
     '{"role":"personal","nome":"Paula Personal","cref":"123456-G/SP","preco_hora":"150"}', now(), now());
  update public.personal_trainers set cref_validado = true, latitude = lat, longitude = lng, disponivel = true
   where profile_id = u_pers returning id into pid;
  insert into public.consentimentos (user_id, documento, versao) values
    (a_org, 'contrato-aluno', 'teste'), (a_inv, 'contrato-aluno', 'teste'), (a_out, 'contrato-aluno', 'teste'), (u_pers, 'contrato-personal', 'teste');
  perform pg_temp.chk('0 pessoa extra = 50% do preço', (select preco_pessoa_extra = 75 from public.personal_trainers where id = pid));

  -- ───── A: treino individual; código no local; confirmação; carteira e saque ─────
  begin
    perform pg_temp.como(a_org);
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 1, %L, %L, %s, %s)', pid, t0, 'academia', 'Academia Teste', lat, lng));
    perform pg_temp.chk('A1 sem PAR-Q não agenda', t like '%PAR-Q%', t);
    j := public.salvar_parq(array[false,false,false,false,false,false,false], null, false, true);
    perform pg_temp.chk('A2 PAR-Q válido', (j->>'valido')::boolean, j::text);
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 1, %L, %L, %s, %s)', pid, now() + interval '10 minutes', 'academia', 'Academia Teste', lat, lng));
    perform pg_temp.chk('A3 menos de 30 min bloqueia', t like '%30 minutos%', t);
    ag := public.criar_agendamento(pid, t0, 1, 'academia', 'Academia Teste', lat, lng);
    perform pg_temp.chk('A4 reserva com 30 min para pagar', (select status = 'pendente_pagamento' and valor = 150 and expira_em = now() + interval '30 minutes'
                                                              from public.agendamentos where id = ag));
    perform pg_temp.chk('A5 uma parte reservada', (select count(*) = 1 and sum(valor) = 150 and bool_and(status = 'reservada') from public.cotas where agendamento_id = ag));
    perform pg_temp.chk('A6 código guardado', exists (select 1 from interno.codigos_inicio where agendamento_id = ag));
    perform pg_temp.como(a_out);
    j := public.salvar_parq(array[false,false,false,false,false,false,false], null, false, true);
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 1, %L, %L, %s, %s)', pid, t0 + interval '30 minutes', 'parque', 'Parque X', lat, lng));
    perform pg_temp.chk('A7 horário sobreposto bloqueado', t like '%reservado%', t);
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 2, %L, %L, %s, %s, %L)', pid, date_trunc('minute', now()) + interval '45 minutes',
                             'parque', 'Parque X', lat, lng, 'individual'));
    perform pg_temp.chk('A8 grupo com partes individuais exige 1h30', t like '%1h30%', t);
    perform pg_temp.como(a_org);
    j := public.preparar_pagamento(ag, null);
    pg1 := (j->>'pagamento_id')::uuid;
    perform pg_temp.chk('A9 cobrança da reserva', j->>'finalidade' = 'reserva' and (j->>'valor')::numeric = 150 and (j->>'valor_pix')::numeric = 150, j::text);
    perform pg_temp.chk('A10 reaproveita a cobrança aberta', (public.preparar_pagamento(ag, null)->>'pagamento_id')::uuid = pg1);
    perform pg_temp.chk('A11 confirma o Pix', public.confirmar_pagamento(pg1, 150) = 'confirmado');
    perform pg_temp.chk('A12 aviso repetido do gateway é ignorado', public.confirmar_pagamento(pg1, 150) = 'ja_confirmado');
    perform pg_temp.chk('A13 treino confirmado', (select status from public.agendamentos where id = ag) = 'confirmado');
    select codigo into cod from interno.codigos_inicio where agendamento_id = ag;
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'me chama no (11) 98765-4321'));
    perform pg_temp.chk('A14 chat barra telefone', t like '%telefone%', t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'manda no ana.silva@gmail.com'));
    perform pg_temp.chk('A15 chat barra e-mail', t like '%e-mail%', t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'olha www.meusite.com.br'));
    perform pg_temp.chk('A16 chat barra link', t like '%Links%', t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'segue no insta @ana.fit'));
    perform pg_temp.chk('A17 chat barra perfil de rede social', t like '%redes sociais%', t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'o código é ' || cod));
    perform pg_temp.chk('A18 chat barra o código vindo do aluno', t like '%código de início%', t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, a_org, 'Chego 5 min antes. CEP 01310-100, portão 2'));
    perform pg_temp.chk('A19 chat aceita texto comum com CEP', t is null, t);
    t := pg_temp.erro(format('insert into public.mensagens (agendamento_id, autor_id, texto) values (%L, %L, %L)', ag, u_pers, 'Sala ' || cod || ', 2º andar'));
    perform pg_temp.chk('A20 personal escreve os mesmos números', t is null, t);
    update public.agendamentos set inicio = now() - interval '5 minutes', fim = now() + interval '55 minutes' where id = ag;
    t := pg_temp.erro(format('select public.meu_codigo(%L, %s, %s)', ag, lat + 0.01, lng));
    perform pg_temp.chk('A21 código só aparece no local', t like '%m do ponto%', t);
    perform pg_temp.chk('A22 código no local (22 m)', public.meu_codigo(ag, lat + 0.0002, lng) = cod);
    perform pg_temp.chk('A23 chegada do aluno registrada', (select checkin_aluno_em is not null from public.agendamentos where id = ag));
    perform pg_temp.como(u_pers);
    j := public.iniciar_treino(ag, lpad(((cod::int + 1) % 10000)::text, 4, '0'), lat, lng);
    perform pg_temp.chk('A24 código errado conta tentativa', not (j->>'ok')::boolean and (j->>'restantes')::int = 4, j::text);
    j := public.iniciar_treino(ag, cod, lat, lng);
    perform pg_temp.chk('A25 código certo inicia', (j->>'ok')::boolean and (select status from public.agendamentos where id = ag) = 'em_andamento', j::text);
    perform pg_temp.como(a_org);
    t := pg_temp.erro(format('select public.contestar_treino(%L, %L)', ag, 'nao_aconteceu'));
    perform pg_temp.chk('A26 contestação só depois do fim', t like '%depois que o treino termina%', t);
    perform pg_temp.como(u_pers);
    j := public.finalizar_treino(ag);
    perform pg_temp.chk('A27 finalizado; liberação em 48 h nos primeiros treinos', j->>'status' = 'concluido'
                         and (j->>'liberar_em')::timestamptz = now() + interval '48 hours', j::text);
    update public.agendamentos set iniciado_em = now() - interval '60 minutes' where id = ag;
    perform pg_temp.como(a_org);
    j := public.contestar_treino(ag, 'nao_aconteceu', 'teste');
    perform pg_temp.chk('A28 "não aconteceu" com código usado é recusada', j->>'status' = 'rejeitada_auto' and not (j->>'congela')::boolean, j::text);
    j := public.confirmar_treino(ag, 5, 'Ótimo treino');
    perform pg_temp.chk('A29 confirmação libera na hora', (j->>'liberadas')::int = 1, j::text);
    perform pg_temp.chk('A30 carteira recebe 85%', (select valor = 127.50 and bruto = 150 and taxa = 22.50 and tipo = 'treino'
                                                     from public.carteira_lancamentos where agendamento_id = ag));
    perform pg_temp.chk('A31 avaliação registrada', (select nota = 5 from public.avaliacoes where agendamento_id = ag and aluno_id = a_org));
    perform pg_temp.como(u_pers);
    j := public.minha_carteira();
    perform pg_temp.chk('A32 saldo disponível', (j->>'disponivel')::numeric = 127.50, j::text);
    t := pg_temp.erro('select public.solicitar_saque(50)');
    perform pg_temp.chk('A33 saque pede dados de recebimento', t like '%dados de recebimento%', t);
    t := pg_temp.erro(format('select public.salvar_dados_recebimento(%L, %L, %L, %L)', 'Paula Personal', '111.111.111-11', 'cpf', '11111111111'));
    perform pg_temp.chk('A34 CPF inválido recusado', t like '%CPF inválido%', t);
    j := public.salvar_dados_recebimento('Paula Personal', '529.982.247-25', 'cpf', '529.982.247-25');
    perform pg_temp.chk('A35 dados salvos e mascarados', j->>'cpf' = '***.982.247-**', j::text);
    t := pg_temp.erro('select public.solicitar_saque(10)');
    perform pg_temp.chk('A36 saque mínimo', t like '%mínimo%', t);
    t := pg_temp.erro('select public.solicitar_saque(200)');
    perform pg_temp.chk('A37 saque acima do saldo', t like '%insuficiente%', t);
    j := public.solicitar_saque(50);
    perform pg_temp.chk('A38 saque solicitado', (j->>'saldo')::numeric = 77.50, j::text);
    perform public.marcar_saque((j->>'id')::uuid, false, 'teste');
    perform pg_temp.chk('A39 saque recusado volta ao saldo', (public.minha_carteira()->>'disponivel')::numeric = 127.50);
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('A abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── B: grupo de 3 em casa, cada um paga a sua parte; reduzir; cancelamentos ─────
  begin
    perform pg_temp.como(a_org);
    ag2 := public.criar_agendamento(pid, t0 + interval '2 hours', 3, 'domicilio', 'Rua Teste, 123 - Apto 45', lat2, lng2, 'individual');
    select convite_token into tok from public.agendamentos where id = ag2;
    perform pg_temp.chk('B1 grupo criado com endereço aproximado', (select modo_pagamento = 'individual' and valor = 300 and participantes = 3
        and local_nome = 'Endereço do aluno' and ponto_latitude = -23.57 and ponto_longitude = -46.65 and grupo_ate = now() + interval '2 hours'
        from public.agendamentos where id = ag2) and char_length(tok) = 8);
    perform pg_temp.chk('B2 três partes de R$ 100', (select string_agg(status || ':' || valor, ',' order by numero) from public.cotas where agendamento_id = ag2)
                         = 'reservada:100.00,aberta:100.00,aberta:100.00',
                         (select string_agg(status || ':' || valor, ',' order by numero) from public.cotas where agendamento_id = ag2));
    perform pg_temp.como(a_inv);
    j := public.ver_convite(lower(left(tok, 4)) || '-' || lower(right(tok, 4)));
    perform pg_temp.chk('B3 convite fechado antes do organizador pagar', not (j->>'aberto')::boolean, j::text);
    perform pg_temp.como(a_org);
    j := public.preparar_pagamento(ag2);
    perform pg_temp.chk('B4 organizador paga a parte dele', j->>'finalidade' = 'reserva' and (j->>'valor')::numeric = 100, j::text);
    perform public.confirmar_pagamento((j->>'pagamento_id')::uuid, 100);
    perform pg_temp.chk('B5 aguardando o grupo', (select status from public.agendamentos where id = ag2) = 'aguardando_grupo');
    perform pg_temp.como(a_inv);
    t := pg_temp.erro(format('select public.entrar_no_grupo(%L)', tok));
    perform pg_temp.chk('B6 convidado sem PAR-Q não entra', t like '%PAR-Q%', t);
    j := public.salvar_parq(array[false,true,false,false,false,false,false], 'asma leve', false, true);
    perform pg_temp.chk('B7 "sim" sem liberação médica não vale', not (j->>'valido')::boolean, j::text);
    j := public.salvar_parq(array[false,true,false,false,false,false,false], 'asma leve', true, true);
    perform pg_temp.chk('B8 com liberação médica vale', (j->>'valido')::boolean, j::text);
    j := public.ver_convite(lower(left(tok, 4)) || '-' || lower(right(tok, 4)));
    perform pg_temp.chk('B9 convite aberto com endereço oculto', (j->>'aberto')::boolean and (j->>'vagas_abertas')::int = 2
                         and (j->>'valor_por_pessoa')::numeric = 100 and j->>'local_nome' like 'Casa do organizador%', j::text);
    j := public.entrar_no_grupo(lower(left(tok, 4)) || '-' || lower(right(tok, 4)));
    perform pg_temp.chk('B10 vaga reservada', j->>'status' = 'reservada' and (j->>'valor')::numeric = 100, j::text);
    perform pg_temp.chk('B11 endereço oculto antes de pagar', (select not endereco_liberado and local_nome = 'Endereço do aluno' and papel = 'convidado'
                                                                from public.meus_agendamentos() where id = ag2));
    j := public.preparar_pagamento(ag2);
    perform pg_temp.chk('B12 Pix da própria parte', j->>'finalidade' = 'minha_cota' and (j->>'valor')::numeric = 100, j::text);
    perform public.confirmar_pagamento((j->>'pagamento_id')::uuid, 100);
    perform pg_temp.chk('B13 endereço liberado depois de pagar', (select endereco_liberado and local_nome = 'Rua Teste, 123 - Apto 45' and ponto_latitude = lat2
                                                                   from public.meus_agendamentos() where id = ag2));
    perform pg_temp.chk('B14 convidado com parte paga conversa', public.pode_conversar(ag2));
    perform pg_temp.como(a_out);
    perform pg_temp.chk('B15 quem não participa não vê nem conversa', not public.pode_conversar(ag2) and not public.pode_ver_agendamento(ag2));
    perform pg_temp.como(a_org);
    j := public.detalhe_agendamento(ag2);
    perform pg_temp.chk('B16 cobrir R$ 100 ou reduzir por R$ 25', (j->>'valor_cobrir')::numeric = 100 and (j->>'valor_reduzir')::numeric = 25, j::text);
    j := public.preparar_pagamento(ag2, 'cobrir');
    pgx := (j->>'pagamento_id')::uuid;
    perform pg_temp.chk('B17 cobrir gera Pix de R$ 100', (j->>'valor')::numeric = 100, j::text);
    j := public.preparar_pagamento(ag2, 'reduzir');
    perform pg_temp.chk('B18 trocar para reduzir desfaz o cobrir', (j->>'valor')::numeric = 25
                         and (select status from public.pagamentos where id = pgx) = 'cancelado'
                         and (select count(*) from public.cotas where agendamento_id = ag2 and status = 'aberta') = 1, j::text);
    perform public.confirmar_pagamento((j->>'pagamento_id')::uuid, 25);
    perform pg_temp.chk('B19 grupo reduzido a 2 por R$ 225', (select status = 'confirmado' and participantes = 2 and valor = 225
                                                               from public.agendamentos where id = ag2));
    perform pg_temp.como(u_pers);
    perform pg_temp.chk('B20 personal vê o endereço com o treino confirmado', (select endereco_liberado and local_nome = 'Rua Teste, 123 - Apto 45'
                                                                               from public.meus_agendamentos() where id = ag2));
    j := public.detalhe_agendamento(ag2);
    perform pg_temp.chk('B21 personal vê o PAR-Q dos dois', jsonb_array_length(j->'parq') = 2 and exists (
                         select 1 from jsonb_array_elements(j->'parq') e where (e->>'alguma_sim')::boolean and (e->>'liberacao_medica')::boolean), j->>'parq');
    perform pg_temp.como(a_inv);
    j := public.cancelar_agendamento(ag2);
    perform pg_temp.chk('B22 convidado cancela a parte dele com 100%', (j->>'reembolso')::numeric = 100 and (j->>'pct')::numeric = 1
                         and j->>'status' = 'confirmado', j::text);
    perform pg_temp.chk('B23 estorno do convidado na fila', (select count(*) = 1 and sum(valor) = 100 from public.reembolsos
                                                              where agendamento_id = ag2 and beneficiario_id = a_inv and status = 'pendente'));
    perform pg_temp.como(u_pers);
    j := public.cancelar_agendamento(ag2);
    perform pg_temp.chk('B24 personal cancela: tudo de volta', j->>'status' = 'cancelado_personal' and (j->>'reembolso')::numeric = 125, j::text);
    perform pg_temp.chk('B25 crédito só para quem ainda tinha parte paga',
      (select count(*) from public.creditos where agendamento_id = ag2 and aluno_id = a_org and valor = 10) = 1
      and not exists (select 1 from public.creditos where agendamento_id = ag2 and aluno_id = a_inv));
    perform pg_temp.chk('B26 ocorrência do personal', (select count(*) from public.ocorrencias_personal where personal_id = pid) = 1);
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('B abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── C: crédito abate o próximo Pix ─────
  begin
    perform pg_temp.como(a_org);
    perform pg_temp.chk('C1 saldo de crédito', (public.meus_creditos()->>'saldo')::numeric = 10);
    ag3 := public.criar_agendamento(pid, t0 + interval '4 hours', 1, 'parque', 'Parque Ibirapuera, portão 3', lat, lng);
    j := public.preparar_pagamento(ag3);
    perform pg_temp.chk('C2 crédito abate o Pix', (j->>'valor_credito')::numeric = 10 and (j->>'valor_pix')::numeric = 140, j::text);
    t := pg_temp.erro(format('select public.confirmar_pagamento(%L, 150)', j->>'pagamento_id'));
    perform pg_temp.chk('C3 valor divergente recusado', t like '%divergente%', t);
    perform pg_temp.chk('C4 confirma com o valor do Pix', public.confirmar_pagamento((j->>'pagamento_id')::uuid, 140) = 'confirmado');
    perform pg_temp.chk('C5 crédito consumido', (public.meus_creditos()->>'saldo')::numeric = 0);
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('C abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── I: bloqueio, denúncia e catálogo ─────
  begin
    perform pg_temp.como(a_out);
    perform pg_temp.chk('I1 catálogo com preço extra, treinos e nota', (select preco_pessoa_extra = 75 and treinos_concluidos = 1 and rating = 5
                                                                          and total_avaliacoes = 1 from public.personais_publicos() where id = pid));
    perform pg_temp.como(a_inv);
    perform public.bloquear_usuario(u_pers);
    perform pg_temp.chk('I2 bloqueado some do catálogo', not exists (select 1 from public.personais_publicos() where id = pid));
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 1, %L, %L, %s, %s)', pid, t0 + interval '20 hours', 'parque', 'Parque', lat, lng));
    perform pg_temp.chk('I3 bloqueio impede agendar', t like '%Não é possível agendar%', t);
    perform public.desbloquear_usuario(u_pers);
    perform pg_temp.chk('I4 desbloqueio devolve ao catálogo', exists (select 1 from public.personais_publicos() where id = pid));
    perform public.denunciar(ag2, 'conduta', 'teste de denúncia', true, null);
    perform pg_temp.chk('I5 denúncia com bloqueio', exists (select 1 from public.denuncias where autor_id = a_inv and denunciado_id = u_pers and agendamento_id = ag2)
                         and exists (select 1 from public.bloqueios where autor_id = a_inv and bloqueado_id = u_pers));
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('I abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── D/E/F: ausências, suspensão e rotina ─────
  begin
    perform pg_temp.como(a_out);
    d1 := public.criar_agendamento(pid, t0 + interval '6 hours', 1, 'academia', 'Academia D1', lat, lng);
    perform public.preparar_pagamento(d1);   -- Pix gerado e não pago
    d2 := public.criar_agendamento(pid, t0 + interval '8 hours', 2, 'parque', 'Parque D2', lat, lng, 'individual');
    perform pg_temp.pagar(d2);
    d3 := public.criar_agendamento(pid, t0 + interval '10 hours', 1, 'academia', 'Academia D3', lat, lng); perform pg_temp.pagar(d3);
    d4 := public.criar_agendamento(pid, t0 + interval '12 hours', 1, 'academia', 'Academia D4', lat, lng); perform pg_temp.pagar(d4);
    e1 := public.criar_agendamento(pid, t0 + interval '14 hours', 1, 'parque', 'Parque E1', lat, lng); perform pg_temp.pagar(e1);
    e2 := public.criar_agendamento(pid, t0 + interval '16 hours', 1, 'parque', 'Parque E2', lat, lng); perform pg_temp.pagar(e2);
    f1 := public.criar_agendamento(pid, t0 + interval '18 hours', 1, 'academia', 'Academia F1', lat, lng); perform pg_temp.pagar(f1);
    perform pg_temp.chk('D0 reservas pagas', (select count(*) from public.agendamentos where id in (d3, d4, e1, e2, f1) and status = 'confirmado') = 5
                         and (select status from public.agendamentos where id = d2) = 'aguardando_grupo');
    perform pg_temp.chk('D0b agenda ocupada com início e fim', (select count(*) from public.horarios_ocupados(pid, now(), now() + interval '2 days')
                                                                 where fim = inicio + interval '1 hour') >= 7);
    -- E: o aluno registra que o personal não veio
    update public.agendamentos set inicio = now() - interval '110 minutes', fim = now() - interval '50 minutes' where id = e1;
    t := pg_temp.erro(format('select public.registrar_ausencia(%L, %s, %s)', e1, lat + 0.01, lng));
    perform pg_temp.chk('E1 ausência exige estar no local', t like '%m do ponto%', t);
    j := public.registrar_ausencia(e1, lat, lng);
    perform pg_temp.chk('E2 personal ausente: reembolso total', j->>'status' = 'cancelado_personal' and (j->>'reembolso')::numeric = 150, j::text);
    perform pg_temp.chk('E3 crédito de R$ 10', exists (select 1 from public.creditos where agendamento_id = e1 and aluno_id = a_out and valor = 10));
    -- F: o personal registra que o aluno não veio
    update public.agendamentos set inicio = now() - interval '175 minutes', fim = now() - interval '115 minutes' where id = f1;
    perform pg_temp.como(u_pers);
    j := public.registrar_ausencia(f1, lat, lng);
    perform pg_temp.chk('F1 aluno ausente', j->>'status' = 'nao_compareceu' and j->>'liberar_em' is not null, j::text);
    -- 3ª ocorrência em 30 dias (cancelamento com menos de 24 h) suspende
    j := public.cancelar_agendamento(e2);
    perform pg_temp.chk('E4 terceira ocorrência suspende por 7 dias', (select suspenso_ate > now() + interval '6 days' and not disponivel
                                                                        from public.personal_trainers where id = pid)
                         and (select count(*) from public.ocorrencias_personal where personal_id = pid) = 3);
    perform pg_temp.como(a_out);
    perform pg_temp.chk('E5 suspenso some do catálogo', not exists (select 1 from public.personais_publicos() where id = pid));
    t := pg_temp.erro(format('select public.criar_agendamento(%L, %L, 1, %L, %L, %s, %s)', pid, t0 + interval '22 hours', 'parque', 'Parque', lat, lng));
    perform pg_temp.chk('E6 suspenso não recebe reservas', t like '%não está disponível%', t);
    -- rotina: reserva vencida, grupo que não fechou, treino não iniciado, treino sem finalização, liberação
    update public.agendamentos set expira_em = now() - interval '1 minute' where id = d1;
    update public.pagamentos set expira_em = now() - interval '1 minute' where agendamento_id = d1;
    update public.cotas set reservada_ate = now() - interval '1 minute' where agendamento_id = d1;
    update public.agendamentos set grupo_ate = now() - interval '1 minute' where id = d2;
    update public.agendamentos set inicio = now() - interval '7 hours', fim = now() - interval '6 hours' where id = d3;
    update public.agendamentos set inicio = now() - interval '5 hours', fim = now() - interval '4 hours', status = 'em_andamento',
           iniciado_em = now() - interval '5 hours' where id = d4;
    update public.cotas set liberar_em = now() - interval '1 minute' where agendamento_id = f1 and status = 'paga';
    j := interno.rotina_pagamentos();
    perform pg_temp.chk('D1 rotina', (j->>'expiradas')::int = 1 and (j->>'grupos_encerrados')::int = 1 and (j->>'concluidos')::int = 1
                         and (j->>'resolvidos')::int = 1 and (j->>'liberadas')::int = 1, j::text);
    perform pg_temp.chk('D2 reserva vencida expira', (select status from public.agendamentos where id = d1) = 'expirado'
                         and (select status from public.pagamentos where agendamento_id = d1) = 'expirado');
    perform pg_temp.chk('D3 grupo incompleto devolve tudo', (select status from public.agendamentos where id = d2) = 'expirado'
                         and (select sum(valor) from public.reembolsos where agendamento_id = d2) = 112.50);
    perform pg_temp.chk('D4 ninguém iniciou: não realizado e devolvido', (select status from public.agendamentos where id = d3) = 'nao_realizado'
                         and (select sum(valor) from public.reembolsos where agendamento_id = d3) = 150);
    perform pg_temp.chk('D5 sem finalização vira concluído com liberação agendada', (select status from public.agendamentos where id = d4) = 'concluido'
                         and exists (select 1 from public.cotas where agendamento_id = d4 and liberar_em is not null));
    perform pg_temp.chk('D6 liberação automática da falta do aluno', exists (select 1 from public.carteira_lancamentos
                         where agendamento_id = f1 and tipo = 'ausencia_aluno' and valor = 127.50));
    t := public.confirmar_pagamento((select id from public.pagamentos where agendamento_id = d1), 150);
    perform pg_temp.chk('D7 Pix que chega depois do prazo volta inteiro', t = 'devolvido'
                         and (select sum(valor) from public.reembolsos where agendamento_id = d1) = 150, t);
    -- fila de estornos
    select count(*) into qtd from public.reivindicar_reembolsos(100, null);
    perform pg_temp.chk('R1 fila de estornos reivindicada', qtd >= 6 and not exists (select 1 from public.reembolsos where status = 'pendente' and valor > 0), qtd::text);
    perform public.concluir_reembolso((select id from public.reembolsos where agendamento_id = d3 limit 1), true, 'MP-123');
    perform public.concluir_reembolso((select id from public.reembolsos where agendamento_id = d2 limit 1), false, null, 'gateway fora do ar');
    perform pg_temp.chk('R2 estorno concluído e falha reagendada',
      (select status = 'concluido' and gateway_refund_id = 'MP-123' from public.reembolsos where agendamento_id = d3 limit 1)
      and (select status = 'pendente' and proximo_em > now() and erro = 'gateway fora do ar' from public.reembolsos where agendamento_id = d2 limit 1));
    insert into interno.config values ('functions_url', 'https://exemplo.invalid/functions/v1') on conflict (chave) do update set valor = excluded.valor;
    update public.reembolsos set proximo_em = now() - interval '1 minute' where agendamento_id = d2;
    perform interno.disparar_reembolsos();
    perform pg_temp.chk('R3 disparo cria um nonce de uso único', (select count(*) from interno.cron_nonces) = 1);
    perform pg_temp.chk('R4 nonce vale uma vez', public.usar_nonce((select nonce from interno.cron_nonces limit 1)) and not public.usar_nonce('x'));
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('D/E/F abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── G: o que o app enxerga direto nas tabelas (papel authenticated) ─────
  declare v1 int; v2 int; v3 int; g1 text; g2 text; g3 text; g4 text;
  begin
    perform pg_temp.como(a_inv);
    set local role authenticated;
    select count(*) into v1 from public.agendamentos;
    select count(*) into v2 from public.pagamentos;
    begin perform count(*) from public.cotas; exception when others then g1 := sqlerrm; end;
    begin perform count(*) from interno.codigos_inicio; exception when others then g2 := sqlerrm; end;
    begin perform public.confirmar_pagamento(pg1); exception when others then g3 := sqlerrm; end;
    begin insert into public.mensagens (agendamento_id, autor_id, texto) values (ag2, a_inv, 'oi'); exception when others then g4 := sqlerrm; end;
    select count(*) into v3 from public.meus_agendamentos();
    reset role;
    perform pg_temp.chk('G1 vê só os próprios treinos', v1 = 1, v1::text);
    perform pg_temp.chk('G2 vê só os próprios pagamentos', v2 = 1, v2::text);
    perform pg_temp.chk('G3 partes só por função', g1 like '%permission denied%', g1);
    perform pg_temp.chk('G4 esquema interno fechado', g2 like '%permission denied%', g2);
    perform pg_temp.chk('G5 confirmar pagamento é só do servidor', g3 like '%permission denied%', g3);
    perform pg_temp.chk('G6 chat de treino cancelado fechado', g4 like '%row-level security%', g4);
    perform pg_temp.chk('G7 lista do app', v3 = 1, v3::text);
  exception when others then
    reset role;
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('G abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  -- ───── H: LGPD ─────
  begin
    perform pg_temp.como(a_org);
    j := public.exportar_meus_dados();
    perform pg_temp.chk('H1 exportação com pagamentos, partes, créditos e PAR-Q', jsonb_array_length(j->'pagamentos') >= 4
                         and jsonb_array_length(j->'partes') >= 3 and j->'saude_parq' is not null and jsonb_array_length(j->'creditos') = 1);
    t := pg_temp.erro('select public.excluir_minha_conta()');
    perform pg_temp.chk('H2 exclusão bloqueada com treino em aberto', t like '%treinos em aberto%', t);
  exception when others then
    get stacked diagnostics ctx = pg_exception_context;
    perform pg_temp.chk('H abortou', false, sqlerrm || ' | ' || left(ctx, 400));
  end;

  select count(*) filter (where ok), count(*) filter (where not ok),
         coalesce(string_agg(case when not ok then nome || coalesce(' → ' || info, '') end, E'\n' order by res.n), '')
    into v_ok, v_falhas, v_lista from res;
  raise exception E'RESULTADO: % ok, % falha(s)\n%\n-- user=% net=% cron=% realtime=%', v_ok, v_falhas, v_lista, current_user,
    (select extnamespace::regnamespace::text from pg_extension where extname = 'pg_net'),
    (select string_agg(jobname, ',') from cron.job where jobname like 'pp-%'),
    (select string_agg(tablename, ',') from pg_publication_tables where pubname = 'supabase_realtime');
end $t$;
