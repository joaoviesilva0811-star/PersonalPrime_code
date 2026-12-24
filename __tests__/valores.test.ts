/** O que as telas dizem sobre dinheiro, conferido com treinos reais do simulador (mesmas regras do banco). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/demoEngine';
import { avisoCancelamento, pagoNoTreino, partesDevolucao, valorDoCartao } from '../lib/valores';

const H = 3_600_000;
const BASE = new Date(2026, 5, 10, 9, 2).getTime(); // quarta, 09:02 (horário local)
let agora = BASE;
E.definirRelogio(() => agora);
const novo = () => { agora = BASE; return E.criarSeed(BASE); };
const L = E.ALUNO_DEMO;
/** O Intl separa "R$" do número com um espaço que não quebra. */
const txt = (s: string) => s.replace(/\u00a0/g, ' ');

const reservar = (db: E.DemoDB, horas: number, participantes = 1) => E.criarAgendamento(db, L, {
  personalId: 'p5', inicio: new Date(agora + horas * H).toISOString(), participantes, local_tipo: 'academia', local_nome: 'Academia', lat: -23.6, lng: -46.67, modo: 'organizador',
});
const pagar = (db: E.DemoDB, id: string) => E.confirmarPagamento(db, E.prepararPagamento(db, L, id).pagamento_id);
const ver = (db: E.DemoDB, id: string, uid = L) => E.projetar(db, db.ags.find((a) => a.id === id)!, uid)!;

test('Pix aberto não é dinheiro pago: o cartão diz que falta pagar e cancelar não promete devolução', () => {
  const db = novo();
  const id = reservar(db, 5);
  E.prepararPagamento(db, L, id);
  assert.equal(ver(db, id).meu_valor, 200, 'meu_valor já conta o que está sendo pago');
  assert.deepEqual(valorDoCartao(ver(db, id)), { valor: 200, legenda: 'falta pagar' });
  const pago = pagoNoTreino(E.detalheAgendamento(db, L, id));
  assert.deepEqual(pago, { total: 0, credito: 0, guardado: 0 });
  const r = E.cancelarAgendamento(db, L, id);
  assert.equal(avisoCancelamento({ personal: false, pago: pago.guardado, devolvido: r.reembolso }), 'Pronto, cancelado. Nada foi cobrado.');
  assert.equal(valorDoCartao(ver(db, id)).legenda, 'não foi pago');
});

test('pago com crédito: a devolução mostra o total e separa o Pix do crédito', () => {
  const db = novo();
  const id = reservar(db, 5);
  pagar(db, id); // R$ 200: R$ 190 no Pix e R$ 10 de crédito
  assert.equal(valorDoCartao(ver(db, id)).legenda, 'pago');
  assert.deepEqual(pagoNoTreino(E.detalheAgendamento(db, L, id)), { total: 200, credito: 10, guardado: 200 });
  const r = E.cancelarAgendamento(db, L, id);
  const d = E.detalheAgendamento(db, L, id);
  assert.deepEqual(d.meus_reembolsos.map(partesDevolucao), [{ pix: 190, credito: 10, total: 200 }]);
  assert.deepEqual(pagoNoTreino(d), { total: 200, credito: 10, guardado: 0 });
  assert.equal(txt(avisoCancelamento({ personal: false, pago: 200, devolvido: r.reembolso })), 'Pronto, cancelado. Você recebe R$ 200,00 de volta.');
  assert.equal(valorDoCartao(ver(db, id)).legenda, 'devolvido');
});

test('cancelar perto da hora: metade volta; em cima da hora, o aviso não diz que nada foi cobrado', () => {
  let db = novo();
  const meia = reservar(db, 1);
  pagar(db, meia);
  E.cancelarAgendamento(db, L, meia);
  assert.equal(valorDoCartao(ver(db, meia)).legenda, '50% devolvido');

  db = novo();
  const tarde = reservar(db, 2);
  pagar(db, tarde);
  agora += 100 * 60_000;
  const pago = pagoNoTreino(E.detalheAgendamento(db, L, tarde)).guardado;
  const r = E.cancelarAgendamento(db, L, tarde);
  assert.equal(r.reembolso, 0);
  assert.equal(avisoCancelamento({ personal: false, pago, devolvido: 0 }), 'Pronto, cancelado. Em cima da hora, o valor não volta.');
  assert.equal(valorDoCartao(ver(db, tarde)).legenda, 'pago');
});

test('turma: quem abre o Pix para cobrir o resto só tem de volta o que já pagou', () => {
  const db = novo();
  assert.deepEqual(valorDoCartao(ver(db, 'g1')), { valor: 100, legenda: 'sua parte' });
  E.prepararPagamento(db, L, 'g1', 'cobrir'); // mais R$ 100 em aberto
  assert.equal(pagoNoTreino(E.detalheAgendamento(db, L, 'g1')).guardado, 100);
  assert.equal(E.cancelarAgendamento(db, L, 'g1').reembolso, 100);
  const id = reservar(db, 6, 3);
  pagar(db, id);
  assert.equal(valorDoCartao(ver(db, id)).legenda, 'turma toda');
});

test('personal: treino cancelado não mostra repasse que ele não vai receber', () => {
  const db = novo();
  const id = reservar(db, 48);
  pagar(db, id);
  assert.deepEqual(valorDoCartao(ver(db, id, 'u-p5')), { valor: 170, legenda: 'seu repasse' });
  const r = E.cancelarAgendamento(db, 'u-p5', id);
  assert.deepEqual(valorDoCartao(ver(db, id, 'u-p5')), { valor: 0, legenda: 'seu repasse' });
  assert.equal(txt(avisoCancelamento({ personal: true, pago: 0, devolvido: r.reembolso })), 'Treino cancelado. Quem pagou recebe R$ 200,00 de volta.');
});
