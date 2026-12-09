/**
 * Fluxos do pagamento protegido, rodando no simulador da prévia (lib/demoEngine), que segue as
 * mesmas regras das funções do banco. Os mesmos cenários rodam contra o Postgres em
 * supabase/tests/fluxos_pagamento.sql.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/demoEngine';

const MIN = 60_000;
const H = 3_600_000;
const BASE = new Date(2026, 5, 10, 9, 2).getTime(); // quarta, 09:02 (horário local)

let agora = BASE;
E.definirRelogio(() => agora);
const andar = (ms: number) => { agora += ms; };

function novo() {
  agora = BASE;
  return E.criarSeed(BASE);
}
const L = E.ALUNO_DEMO;
const amanha = (h: number) => new Date(2026, 5, 11, h, 0).toISOString();
const noLocal = (db: E.DemoDB, agId: string) => {
  const a = db.ags.find((x) => x.id === agId)!;
  return { latitude: a.priv.latitude, longitude: a.priv.longitude };
};
const cotas = (db: E.DemoDB, agId: string) => db.cotas.filter((c) => c.agendamento_id === agId);
const lancamentos = (db: E.DemoDB, personalId: string) => db.lancs.filter((l) => l.personal_id === personalId);

test('reserva no modo organizador: Pix de 30 min, crédito usado primeiro, confirma', () => {
  const db = novo();
  const id = E.criarAgendamento(db, L, {
    personalId: 'p3', inicio: amanha(10), participantes: 2, local_tipo: 'academia', local_nome: 'Academia Central', lat: -23.55, lng: -46.63, modo: 'organizador',
  });
  const a = db.ags.find((x) => x.id === id)!;
  assert.equal(a.status, 'pendente_pagamento');
  assert.equal(a.valor, 165); // 110 + 55
  assert.equal(new Date(a.expira_em!).getTime() - agora, 30 * MIN);

  assert.equal(E.meusCreditos(db, L).saldo, 10);
  const pg = E.prepararPagamento(db, L, id);
  assert.equal(pg.finalidade, 'reserva');
  assert.equal(pg.valor, 165);
  assert.equal(pg.valor_credito, 10);
  assert.equal(pg.valor_pix, 155);
  assert.equal(E.meusCreditos(db, L).saldo, 0, 'crédito fica reservado enquanto o Pix está aberto');
  assert.equal(E.prepararPagamento(db, L, id).pagamento_id, pg.pagamento_id, 'reabrir a tela não gera outro Pix');

  assert.throws(() => E.confirmarPagamento(db, pg.pagamento_id, 150), /valor divergente/);
  assert.equal(E.confirmarPagamento(db, pg.pagamento_id, 155), 'confirmado');
  assert.equal(E.confirmarPagamento(db, pg.pagamento_id, 155), 'ja_confirmado');
  assert.equal(a.status, 'confirmado');
  assert.equal(db.creditos.find((c) => c.aluno_id === L)!.saldo, 0);
  const v = E.projetar(db, a, L)!;
  assert.equal(v.papel, 'organizador');
  assert.equal(v.meu_valor, 165);
  assert.equal(v.vagas_pagas, 2);
});

test('reserva não paga expira e libera o horário', () => {
  const db = novo();
  const id = E.criarAgendamento(db, L, {
    personalId: 'p3', inicio: amanha(11), participantes: 1, local_tipo: 'parque', local_nome: 'Parque da Luz', lat: -23.53, lng: -46.63, modo: 'organizador',
  });
  assert.equal(E.horariosOcupados(db, 'p3', BASE, BASE + 2 * 24 * H).length, 1);
  andar(31 * MIN);
  E.rotina(db);
  assert.equal(db.ags.find((x) => x.id === id)!.status, 'expirado');
  assert.equal(E.horariosOcupados(db, 'p3', BASE, BASE + 2 * 24 * H).length, 0);
  assert.throws(() => E.prepararPagamento(db, L, id), /não está mais|acabou/);
});

test('regras da reserva: PAR-Q, antecedência, horário ocupado, casa', () => {
  const db = novo();
  const r = { personalId: 'p3', participantes: 1, local_tipo: 'academia' as const, local_nome: 'Academia', lat: -23.5, lng: -46.6, modo: 'organizador' as const };
  assert.throws(() => E.criarAgendamento(db, L, { ...r, inicio: new Date(agora + 20 * MIN).toISOString() }), /30 minutos/);
  assert.throws(() => E.criarAgendamento(db, L, { ...r, inicio: new Date(agora + 61 * 24 * H).toISOString() }), /60 dias/);
  assert.throws(() => E.criarAgendamento(db, L, { ...r, participantes: 2, modo: 'individual', inicio: new Date(agora + 80 * MIN).toISOString() }), /1h30/);
  E.criarAgendamento(db, L, { ...r, inicio: amanha(15) });
  assert.throws(() => E.criarAgendamento(db, L, { ...r, inicio: amanha(15) }), /acabou de ser reservado/);
  delete db.parq[L];
  assert.throws(() => E.criarAgendamento(db, L, { ...r, inicio: amanha(17) }), /PAR-Q/);
  E.salvarParq(db, L, [false, false, false, true, false, false, false], '', false, true);
  assert.throws(() => E.criarAgendamento(db, L, { ...r, inicio: amanha(17) }), /PAR-Q/, 'resposta "sim" pede liberação médica');
  E.salvarParq(db, L, [false, false, false, true, false, false, false], 'Joelho operado em 2024', true, true);
  const casa = E.criarAgendamento(db, L, { ...r, inicio: amanha(18), local_tipo: 'domicilio', local_nome: 'Rua das Flores, 120 — apto 31', lat: -23.56789, lng: -46.65432 });
  const a = db.ags.find((x) => x.id === casa)!;
  assert.equal(a.local_nome, 'Endereço do aluno');
  assert.equal(a.ponto_latitude, -23.57);
  // o personal só vê o endereço depois do pagamento
  assert.equal(E.projetar(db, a, 'u-p3')!.endereco_liberado, false);
  const pg = E.prepararPagamento(db, L, casa);
  E.confirmarPagamento(db, pg.pagamento_id);
  const visto = E.projetar(db, a, 'u-p3')!;
  assert.equal(visto.endereco_liberado, true);
  assert.equal(visto.local_nome, 'Rua das Flores, 120 — apto 31');
});

test('aula em grupo: convidado entra pelo código e paga a parte dele; organizador cobre o resto', () => {
  const db = novo();
  const conv = E.verConvite(db, L, 'prq7-y4ga');
  assert.equal(conv.aberto, true);
  assert.equal(conv.vagas_abertas, 2);
  assert.equal(conv.valor_total, 240); // 120 + 60 + 60
  assert.equal(conv.valor_por_pessoa, 80);
  assert.equal(conv.organizador, 'Marina');

  const e = E.entrarNoGrupo(db, L, 'PRQ7Y4GA');
  assert.equal(e.status, 'reservada');
  assert.deepEqual(E.entrarNoGrupo(db, L, 'PRQ7Y4GA').cota_id, e.cota_id, 'entrar de novo devolve a mesma vaga');
  const pg = E.prepararPagamento(db, L, 'g2');
  assert.equal(pg.finalidade, 'minha_cota');
  assert.equal(pg.valor, 80);
  assert.equal(pg.valor_pix, 70); // R$ 10 de crédito
  E.confirmarPagamento(db, pg.pagamento_id);
  const g2 = db.ags.find((x) => x.id === 'g2')!;
  assert.equal(g2.status, 'aguardando_grupo');
  assert.equal(E.projetar(db, g2, L)!.papel, 'convidado');
  assert.equal(E.projetar(db, g2, L)!.endereco_liberado, true);

  const det = E.detalheAgendamento(db, 'marina', 'g2');
  assert.equal(det.valor_cobrir, 80);
  assert.equal(det.valor_reduzir, 20); // 2 pessoas = 120 + 60 = 180; já pagos 80 (Marina) + 80 (Lucas)
  const cobre = E.prepararPagamento(db, 'marina', 'g2', 'cobrir');
  assert.equal(cobre.valor, 80);
  E.confirmarPagamento(db, cobre.pagamento_id);
  assert.equal(g2.status, 'confirmado');
  assert.equal(E.projetar(db, g2, 'marina')!.meu_valor, 160);
  assert.equal(soma(cotas(db, 'g2').filter((c) => c.status === 'paga').map((c) => c.valor)), 240);
});

test('aula em grupo: organizador reduz o grupo e paga só a diferença', () => {
  const db = novo();
  const det = E.detalheAgendamento(db, L, 'g1');
  assert.equal(det.papel, 'organizador');
  assert.equal(det.valor_cobrir, 100);
  assert.equal(det.valor_reduzir, 25); // 2 pessoas = 225; já pagos 200
  const pg = E.prepararPagamento(db, L, 'g1', 'reduzir');
  assert.equal(pg.valor, 25);
  assert.equal(pg.valor_pix, 15);
  E.confirmarPagamento(db, pg.pagamento_id);
  const g1 = db.ags.find((x) => x.id === 'g1')!;
  assert.equal(g1.status, 'confirmado');
  assert.equal(g1.participantes, 2);
  assert.equal(g1.valor, 225);
  assert.ok(!cotas(db, 'g1').some((c) => c.status === 'aberta'));
});

test('grupo que não fecha no prazo é devolvido a todos', () => {
  const db = novo();
  const g1 = db.ags.find((x) => x.id === 'g1')!;
  agora = new Date(g1.grupo_ate!).getTime() + MIN;
  E.rotina(db);
  assert.equal(g1.status, 'expirado');
  const devolvidos = db.reembs.filter((r) => r.agendamento_id === 'g1');
  assert.equal(soma(devolvidos.map((r) => r.valor)), 200);
  assert.deepEqual(new Set(devolvidos.map((r) => r.beneficiario_id)), new Set([L, 'marina']));
});

test('código de início: só no local, 5 tentativas e bloqueio de 10 min', () => {
  const db = novo();
  const a1 = db.ags.find((x) => x.id === 'a1')!;
  const longe = { latitude: a1.priv.latitude + 0.002, longitude: a1.priv.longitude };
  assert.throws(() => E.meuCodigo(db, L, 'a1', longe), /m do ponto combinado/);
  assert.throws(() => E.meuCodigo(db, L, 'a1', null), /localização/);
  assert.equal(E.meuCodigo(db, L, 'a1', noLocal(db, 'a1')), '5831');
  assert.ok(a1.checkin_aluno_em, 'ver o código registra a chegada do aluno');
  assert.throws(() => E.meuCodigo(db, 'x1', 'a1', noLocal(db, 'a1')), /quem pagou/);

  const camila = 'u-p4';
  for (let i = 1; i <= 4; i++) assert.equal(E.iniciarTreino(db, camila, 'a1', '0000', noLocal(db, 'a1')).restantes, 5 - i);
  const bloqueio = E.iniciarTreino(db, camila, 'a1', '0000', noLocal(db, 'a1'));
  assert.equal(bloqueio.ok, false);
  assert.ok(bloqueio.bloqueado_ate);
  assert.equal(E.iniciarTreino(db, camila, 'a1', '5831', noLocal(db, 'a1')).ok, false, 'bloqueado mesmo com o código certo');
  andar(10 * MIN + 1000);
  const ok = E.iniciarTreino(db, camila, 'a1', '5831', noLocal(db, 'a1'));
  assert.equal(ok.ok, true);
  assert.equal(a1.status, 'em_andamento');
});

test('depois do treino: liberação em 24 h, ou na hora quando o aluno confirma', () => {
  const db = novo();
  const a1 = db.ags.find((x) => x.id === 'a1')!;
  agora = new Date(a1.inicio).getTime() - 5 * MIN;
  E.iniciarTreino(db, 'u-p4', 'a1', '5831', noLocal(db, 'a1'));
  andar(62 * MIN);
  const fim = E.finalizarTreino(db, 'u-p4', 'a1');
  assert.equal(a1.status, 'concluido');
  assert.equal(new Date(fim.liberar_em).getTime() - agora, 24 * H, 'personal experiente: 24 h');
  const antes = lancamentos(db, 'p4').length;
  assert.deepEqual(E.confirmarTreino(db, L, 'a1', 5, 'Ótimo treino'), { liberadas: 1 });
  const l = lancamentos(db, 'p4');
  assert.equal(l.length, antes + 1);
  assert.equal(l.at(-1)!.valor, 76.5); // 85% de 90
  assert.equal(l.at(-1)!.taxa, 13.5);
  assert.ok(db.avaliacoes.some((v) => v.agendamento_id === 'a1' && v.nota === 5));
  assert.throws(() => E.avaliarTreino(db, L, 'a1', 4, ''), /já avaliou/);

  // treino de ontem (c1): ninguém confirmou, a rotina libera depois de 24 h
  const c1 = cotas(db, 'c1')[0];
  agora = new Date(c1.liberar_em!).getTime() + MIN;
  E.rotina(db);
  assert.ok(c1.liberada_em);
  assert.ok(lancamentos(db, 'p2').some((x) => x.cota_id === c1.id));
});

test('contestação: código de início derruba "não aconteceu", outro motivo segura o pagamento', () => {
  const db = novo();
  const r1 = E.contestarTreino(db, L, 'c1', 'nao_aconteceu', 'Não teve treino');
  assert.equal(r1.status, 'rejeitada_auto');
  assert.match(r1.mensagem!, /56 minutos/);
  assert.throws(() => E.contestarTreino(db, L, 'c1', 'nao_aconteceu', ''), /confirma que o treino aconteceu/);
  const r2 = E.contestarTreino(db, L, 'c1', 'incompleto', 'Acabou 20 min antes');
  assert.equal(r2.status, 'aberta');
  assert.equal(r2.congela, true);
  assert.throws(() => E.contestarTreino(db, L, 'c1', 'conduta', ''), /já abriu/);
  assert.equal(E.detalheAgendamento(db, L, 'c1').minha_contestacao?.status, 'aberta');
  const c1 = cotas(db, 'c1')[0];
  agora = new Date(c1.liberar_em!).getTime() + H;
  E.rotina(db);
  assert.equal(c1.liberada_em, null, 'contestado não libera sozinho');
  assert.equal(E.minhaCarteira(db, 'u-p2').em_analise, 102); // 85% de 120
});

test('cancelamento do aluno em 3 faixas e do personal com crédito', () => {
  const mk = (db: E.DemoDB, h: number) => {
    const id = E.criarAgendamento(db, L, { personalId: 'p5', inicio: new Date(agora + h * H).toISOString(), participantes: 1, local_tipo: 'academia', local_nome: 'Academia', lat: -23.6, lng: -46.67, modo: 'organizador' });
    E.confirmarPagamento(db, E.prepararPagamento(db, L, id).pagamento_id);
    return id;
  };
  let db = novo();
  db.creditos = [];
  assert.equal(E.cancelarAgendamento(db, L, mk(db, 3)).reembolso, 200);
  db = novo(); db.creditos = [];
  const meia = mk(db, 1);
  const r = E.cancelarAgendamento(db, L, meia);
  assert.equal(r.pct, 0.5);
  assert.equal(r.reembolso, 100);
  assert.ok(lancamentos(db, 'p5').some((l) => l.tipo === 'cancelamento' && l.valor === 85), 'a parte retida vai ao personal');
  db = novo(); db.creditos = [];
  agora = BASE;
  const tarde = E.criarAgendamento(db, L, { personalId: 'p5', inicio: new Date(agora + 2 * H).toISOString(), participantes: 1, local_tipo: 'academia', local_nome: 'Academia', lat: -23.6, lng: -46.67, modo: 'organizador' });
  E.confirmarPagamento(db, E.prepararPagamento(db, L, tarde).pagamento_id);
  andar(100 * MIN);
  assert.equal(E.cancelarAgendamento(db, L, tarde).reembolso, 0);

  db = novo(); db.creditos = [];
  const p = mk(db, 5);
  const rp = E.cancelarAgendamento(db, 'u-p5', p);
  assert.equal(rp.status, 'cancelado_personal');
  assert.equal(rp.reembolso, 200);
  assert.equal(E.meusCreditos(db, L).saldo, 10, 'menos de 24 h: R$ 10 de crédito');
  const reemb = db.reembs.find((x) => x.agendamento_id === p)!;
  assert.equal(reemb.status, 'pendente', 'o Pix volta para a conta de origem');
});

test('ausência: personal registra falta do aluno; aluno registra falta do personal', () => {
  const db = novo();
  const r0 = db.ags.find((x) => x.id === 'r0')!;
  // a Ana já chegou: o personal não pode marcar falta dela
  agora = new Date(r0.inicio).getTime() + 20 * MIN;
  assert.throws(() => E.registrarAusencia(db, 'u-p1', 'r0', noLocal(db, 'r0')), /registrou chegada/);

  // treino de amanhã do Pedro: ninguém aparece
  const r1 = db.ags.find((x) => x.id === 'r1')!;
  agora = new Date(r1.inicio).getTime() + 10 * MIN;
  assert.throws(() => E.registrarAusencia(db, 'u-p1', 'r1', noLocal(db, 'r1')), /15 minutos/);
  andar(6 * MIN);
  const falta = E.registrarAusencia(db, 'u-p1', 'r1', noLocal(db, 'r1'));
  assert.equal(falta.status, 'nao_compareceu');
  assert.ok(falta.liberar_em);

  // o personal some: o aluno recebe tudo de volta e R$ 10
  const db2 = novo();
  const a1 = db2.ags.find((x) => x.id === 'a1')!;
  agora = new Date(a1.inicio).getTime() + 16 * MIN;
  const r = E.registrarAusencia(db2, L, 'a1', noLocal(db2, 'a1'));
  assert.equal(r.status, 'cancelado_personal');
  assert.equal(r.reembolso, 90);
  assert.equal(E.meusCreditos(db2, L).saldo, 20);
  assert.equal(db2.ocorrencias.length, 1);
});

test('carteira e saque do personal', () => {
  const db = novo();
  const c = E.minhaCarteira(db, 'u-p1');
  assert.ok(c.disponivel > 0);
  assert.equal(c.liberacao_horas, 24);
  assert.ok(c.a_receber.some((x) => x.em_analise), 'contestação aberta aparece em análise');
  assert.ok(c.recebimento && c.recebimento.cpf.startsWith('***'));
  assert.throws(() => E.solicitarSaque(db, 'u-p1', 10), /mínimo/);
  assert.throws(() => E.solicitarSaque(db, 'u-p1', c.disponivel + 1), /insuficiente/);
  const s = E.solicitarSaque(db, 'u-p1', 100);
  assert.equal(s.saldo, Math.round((c.disponivel - 100) * 100) / 100);
  assert.equal(E.minhaCarteira(db, 'u-p1').saques[0].status, 'solicitado');
  assert.throws(() => E.salvarDadosRecebimento(db, 'u-p1', 'Rafael', '52998224725', 'email', 'x@y.com'), /nome completo/);
  assert.throws(() => E.salvarDadosRecebimento(db, 'u-p1', 'Rafael Mendes', '11111111111', 'email', 'x@y.com'), /CPF/);
  const rec = E.salvarDadosRecebimento(db, 'u-p1', 'Rafael Mendes', '529.982.247-25', 'telefone', '(11) 98765-4321');
  assert.equal(rec.chave, '(**) *****-4321');
});

test('bloqueio esconde o personal e impede agendar; denúncia pode bloquear junto', () => {
  const db = novo();
  E.denunciar(db, L, { agendamentoId: 'c1', motivo: 'Comportamento inadequado', descricao: 'Teste', bloquear: true });
  assert.equal(E.meusBloqueios(db, L)[0].usuario_id, 'u-p2');
  assert.throws(() => E.criarAgendamento(db, L, {
    personalId: 'p2', inicio: amanha(16), participantes: 1, local_tipo: 'parque', local_nome: 'Ibirapuera', lat: -23.58, lng: -46.65, modo: 'organizador',
  }), /Não é possível agendar/);
  E.desbloquear(db, L, 'u-p2');
  assert.equal(E.meusBloqueios(db, L).length, 0);
});

function soma(xs: number[]) { return Math.round(xs.reduce((t, x) => t + x, 0) * 100) / 100; }
