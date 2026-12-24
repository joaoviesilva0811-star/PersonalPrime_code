import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escolhas, etapaDe, preparoDoPerfil, proximoTreino, regiaoMarcada, semanaDe, sequencia, segunda } from '../lib/jornada';
import type { AgendamentoStatus, PersonalResumo } from '../types';

const t = (status: AgendamentoStatus, inicio: Date) => ({ status, inicio: inicio.toISOString() });
const em = (dias: number, h = 10, base = new Date(2026, 11, 23, 12)) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias, h);
const QUARTA = new Date(2026, 11, 23, 12); // 23/12/2026

test('etapa: vencido e cancelado não contam como primeira aula marcada', () => {
  assert.equal(etapaDe([]), 'nenhuma');
  assert.equal(etapaDe([t('expirado', em(-1)), t('cancelado_aluno', em(1))]), 'nenhuma');
  assert.equal(etapaDe([t('expirado', em(-1)), t('pendente_pagamento', em(1))]), 'pagar');
  assert.equal(etapaDe([t('pendente_pagamento', em(1)), t('aguardando_grupo', em(2))]), 'marcada');
  assert.equal(etapaDe([t('concluido', em(-3)), t('confirmado', em(2))]), 'feita');
});

test('próximo treino: o mais cedo entre os marcados', () => {
  const a = t('confirmado', em(3)), b = t('aguardando_grupo', em(1)), c = t('concluido', em(-1));
  assert.equal(proximoTreino([a, b, c]), b);
  assert.equal(proximoTreino([c]), null);
});

test('semana começa na segunda, inclusive quando hoje é domingo', () => {
  assert.equal(segunda(new Date(2026, 11, 27, 23, 59)).getDate(), 21);
  assert.equal(segunda(new Date(2026, 11, 21, 0, 0)).getDate(), 21);
});

test('semana: dias treinados, marcados e hoje', () => {
  const s = semanaDe([t('concluido', em(-2)), t('confirmado', em(1)), t('cancelado_aluno', em(2)), t('concluido', em(-9))], QUARTA);
  assert.deepEqual(s.map((d) => d.data.getDate()), [21, 22, 23, 24, 25, 26, 27]);
  assert.deepEqual(s.map((d) => d.feito), [true, false, false, false, false, false, false]);
  assert.deepEqual(s.map((d) => d.marcado), [false, false, false, true, false, false, false]);
  assert.equal(s.findIndex((d) => d.hoje), 2);
});

test('sequência: a semana atual ainda sem treino não quebra', () => {
  assert.equal(sequencia([], QUARTA), 0);
  assert.equal(sequencia([t('concluido', em(-7)), t('concluido', em(-14))], QUARTA), 2);
  assert.equal(sequencia([t('concluido', em(-1)), t('concluido', em(-7)), t('concluido', em(-21))], QUARTA), 2);
  assert.equal(sequencia([t('concluido', em(-14))], QUARTA), 0);
});

const p = (id: string, preco_hora: number, rating: number, total_avaliacoes: number) => ({ id, preco_hora, rating, total_avaliacoes } as PersonalResumo);

test('sugestões: motivo real de cada uma, sem repetir a pessoa', () => {
  const l = [{ p: p('a', 120, 4.9, 30), d: 3000 }, { p: p('b', 90, 4.7, 12), d: 500 }, { p: p('c', 150, 4.9, 8), d: 900 }, { p: p('d', 200, 0, 0), d: 700 }];
  const e = escolhas(l);
  assert.deepEqual(e.map((x) => [x.p.id, x.motivos]), [['b', ['perto', 'preco']], ['a', ['nota']], ['d', []]]);
  assert.deepEqual(escolhas([]), []);
});

test('sugestões: sem avaliação e com o mesmo preço, só a distância vira motivo', () => {
  const e = escolhas([{ p: p('a', 100, 0, 0), d: 900 }, { p: p('b', 100, 0, 0), d: 400 }]);
  assert.deepEqual(e.map((x) => [x.p.id, x.motivos]), [['b', ['perto']], ['a', []]]);
});

test('personal: o ponto que vem do cadastro não conta como região marcada', () => {
  assert.equal(regiaoMarcada({ latitude: Number('-23.5614000'), longitude: Number('-46.6559000') }), false);
  assert.equal(regiaoMarcada({ latitude: 0, longitude: 0 }), false);
  assert.equal(regiaoMarcada({ latitude: -23.5505, longitude: -46.6333 }), true);
});

test('personal: preparo do perfil lista o que falta na ordem', () => {
  const novo = { telefone: false, foto: false, fotos: 0, latitude: -23.5614, longitude: -46.6559, pix: false, cref: false };
  assert.deepEqual(preparoDoPerfil(novo).filter((i) => i.feito), []);
  const quase = preparoDoPerfil({ ...novo, telefone: true, foto: true, fotos: 3, latitude: -22.9, longitude: -43.2 });
  assert.deepEqual(quase.filter((i) => !i.feito).map((i) => i.id), ['pix', 'cref']);
});
