import test from 'node:test';
import assert from 'node:assert/strict';
import {
  precoSessao, partesIndividuais, previewRepasse, pctReembolsoAluno, reembolsoCancelamentoAluno, faixaCancelamento,
  reembolsoCancelamentoPersonal, personalAusente, janelaAusencia, janelaCodigo, horasLiberacao, distanciaMetros,
  dentroDoRaio, expiracaoReserva, reservaExpirada, grupoAte, podePagamentoIndividual, normalizarConvite,
  expiracaoCompartilhamento, filtroChat, senhaForte, validarCPF, formatarCPF, validarChavePix, validarCREF,
  validarTelefoneBR, formatarTelefone, chaveDia, gerarSlots, proximosDias,
} from '../lib/rules';

const H = 3_600_000;
const M = 60_000;

test('preço: sessão + acréscimo por pessoa, até 4 pessoas', () => {
  assert.equal(precoSessao(150, 75, 1), 150);
  assert.equal(precoSessao(150, 75, 3), 300);
  assert.equal(precoSessao(150, 75, 9), 375); // no máximo 4 pessoas
  assert.equal(precoSessao(150, 75, 0), 150);
});

test('cada um paga a sua parte: convidados no centavo, organizador com a sobra', () => {
  assert.deepEqual(partesIndividuais(300, 3), { convidado: 100, organizador: 100 });
  assert.deepEqual(partesIndividuais(100, 3), { convidado: 33.33, organizador: 33.34 });
  assert.deepEqual(partesIndividuais(240, 2), { convidado: 120, organizador: 120 });
  const { convidado, organizador } = partesIndividuais(287.5, 4);
  assert.equal(Math.round((convidado * 3 + organizador) * 100) / 100, 287.5);
});

test('comissão de 15% e repasse de 85%', () => {
  assert.deepEqual(previewRepasse(200), { personal: 170, plataforma: 30 });
  assert.deepEqual(previewRepasse(99.99), { personal: 84.99, plataforma: 15 });
});

test('cancelamento do aluno em três faixas: 2 h, 30 min, depois', () => {
  const agora = new Date('2026-01-10T10:00:00');
  assert.equal(pctReembolsoAluno(new Date('2026-01-10T12:00:00'), agora), 1);
  assert.equal(pctReembolsoAluno(new Date('2026-01-10T11:59:00'), agora), 0.5);
  assert.equal(pctReembolsoAluno(new Date('2026-01-10T10:30:00'), agora), 0.5);
  assert.equal(pctReembolsoAluno(new Date('2026-01-10T10:29:00'), agora), 0);
  assert.equal(reembolsoCancelamentoAluno(150, new Date('2026-01-10T11:00:00'), agora).valor, 75);
  const f = faixaCancelamento(new Date('2026-01-10T15:00:00'), agora);
  assert.equal(f.pct, 1);
  assert.equal(f.depois, 0.5);
  assert.equal(f.ate?.getTime(), new Date('2026-01-10T13:00:00').getTime());
});

test('personal cancela: tudo de volta, e crédito de R$ 10 com menos de 24 h', () => {
  const agora = new Date('2026-01-10T10:00:00');
  assert.deepEqual(reembolsoCancelamentoPersonal(90, new Date('2026-01-12T10:00:00'), agora), { pct: 1, valor: 90, credito: 0, tardio: false });
  assert.deepEqual(reembolsoCancelamentoPersonal(90, new Date('2026-01-10T20:00:00'), agora), { pct: 1, valor: 90, credito: 10, tardio: true });
});

test('tolerância de 15 min e janelas do dia do treino', () => {
  const ini = new Date('2026-01-10T10:00:00');
  const fim = new Date('2026-01-10T11:00:00');
  assert.equal(personalAusente(ini, null, new Date('2026-01-10T10:14:00')), false);
  assert.equal(personalAusente(ini, null, new Date('2026-01-10T10:16:00')), true);
  assert.equal(personalAusente(ini, new Date('2026-01-10T10:05:00'), new Date('2026-01-10T10:30:00')), false);
  assert.equal(janelaAusencia(ini, fim, new Date('2026-01-10T10:10:00')), 'cedo');
  assert.equal(janelaAusencia(ini, fim, new Date('2026-01-10T10:20:00')), 'aberta');
  assert.equal(janelaAusencia(ini, fim, new Date('2026-01-10T13:01:00')), 'encerrada');
  assert.equal(janelaCodigo(ini, fim, new Date('2026-01-10T09:29:00')), 'cedo');
  assert.equal(janelaCodigo(ini, fim, new Date('2026-01-10T09:30:00')), 'aberta');
  assert.equal(janelaCodigo(ini, fim, new Date('2026-01-10T11:01:00')), 'encerrada');
});

test('liberação em 48 h nos 5 primeiros treinos, depois 24 h', () => {
  assert.equal(horasLiberacao(0), 48);
  assert.equal(horasLiberacao(4), 48);
  assert.equal(horasLiberacao(5), 24);
});

test('check-in a até 50 m', () => {
  const p = { latitude: -23.5614, longitude: -46.6559 };
  const perto = { latitude: -23.56165, longitude: -46.6559 }; // ~28 m
  const longe = { latitude: -23.5625, longitude: -46.6559 }; // ~120 m
  assert.ok(distanciaMetros(p, perto) < 50);
  assert.ok(dentroDoRaio(perto, p));
  assert.ok(!dentroDoRaio(longe, p));
});

test('prazos: Pix em 30 min, grupo em 2 h (até 1 h antes), link por 4 h', () => {
  const t = new Date('2026-01-10T10:00:00Z');
  assert.equal(expiracaoReserva(t).getTime() - t.getTime(), 30 * M);
  assert.equal(expiracaoCompartilhamento(t).getTime() - t.getTime(), 4 * H);
  assert.equal(reservaExpirada(new Date(t.getTime() - 1), t), true);
  assert.equal(reservaExpirada(new Date(t.getTime() + 1000), t), false);
  assert.equal(grupoAte(t, new Date(t.getTime() + 10 * H)).getTime(), t.getTime() + 2 * H);
  assert.equal(grupoAte(t, new Date(t.getTime() + 2 * H)).getTime(), t.getTime() + 1 * H);
  assert.equal(podePagamentoIndividual(new Date(t.getTime() + 89 * M), t), false);
  assert.equal(podePagamentoIndividual(new Date(t.getTime() + 90 * M), t), true);
});

test('código do convite aceita espaços, traço e minúsculas', () => {
  assert.equal(normalizarConvite(' k7m2-q9px '), 'K7M2Q9PX');
});

test('chat protegido: sem telefone, e-mail, link, chave Pix ou @', () => {
  assert.equal(filtroChat('Te espero no portão 2 às 7h'), null);
  assert.equal(filtroChat('Combinado, série de 12 repetições'), null);
  assert.notEqual(filtroChat('me chama no 11 98765-4321'), null);
  assert.notEqual(filtroChat('manda no joao@gmail.com'), null);
  assert.notEqual(filtroChat('olha www.site.com.br'), null);
  assert.notEqual(filtroChat('me segue @joao.fit'), null);
  assert.notEqual(filtroChat('pix 123e4567-e89b-12d3-a456-426614174000'), null);
});

test('senha forte', () => {
  assert.equal(senhaForte('abc').ok, false);
  assert.equal(senhaForte('Senha@123').ok, true);
  assert.equal(senhaForte('senha@123').maiuscula, false);
});

test('CPF, chave Pix, CREF e telefone', () => {
  assert.equal(validarCPF('529.982.247-25'), true);
  assert.equal(validarCPF('111.111.111-11'), false);
  assert.equal(validarCPF('529.982.247-24'), false);
  assert.equal(formatarCPF('52998224725'), '529.982.247-25');
  assert.equal(validarChavePix('cpf', '529.982.247-25', '52998224725'), null);
  assert.notEqual(validarChavePix('cpf', '111.444.777-35', '52998224725'), null); // a chave CPF é do titular
  assert.equal(validarChavePix('email', 'rafa@exemplo.com', '52998224725'), null);
  assert.notEqual(validarChavePix('email', 'rafa@', '52998224725'), null);
  assert.equal(validarChavePix('telefone', '(11) 98765-4321', '52998224725'), null);
  assert.equal(validarChavePix('aleatoria', '123e4567-e89b-12d3-a456-426614174000', '52998224725'), null);
  assert.equal(validarCREF('012345-G/SP'), true);
  assert.equal(validarCREF('12345'), false);
  assert.equal(validarTelefoneBR('(11) 98765-4321'), true);
  assert.equal(validarTelefoneBR('1198765'), false);
  assert.equal(formatarTelefone('11987654321'), '(11) 98765-4321');
});

test('datas locais e horários livres', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  const dia = new Date(2026, 5, 10);
  const agora = new Date(2026, 5, 10, 9, 20);
  const ocupado = { inicio: new Date(2026, 5, 10, 14, 0), fim: new Date(2026, 5, 10, 15, 0) };
  const meia = { inicio: new Date(2026, 5, 10, 16, 30), fim: new Date(2026, 5, 10, 17, 30) };
  const slots = gerarSlots(dia, [ocupado, meia], agora);
  assert.equal(slots.find((s) => s.hora === 9)!.livre, false); // já passou
  assert.equal(slots.find((s) => s.hora === 10)!.livre, true); // 40 min de antecedência
  assert.equal(slots.find((s) => s.hora === 14)!.livre, false); // ocupado
  assert.equal(slots.find((s) => s.hora === 16)!.livre, false); // sobrepõe 16h30
  assert.equal(slots.find((s) => s.hora === 17)!.livre, false);
  assert.equal(slots.find((s) => s.hora === 18)!.livre, true);
  const cedo = gerarSlots(dia, [], new Date(2026, 5, 10, 9, 45));
  assert.equal(cedo.find((s) => s.hora === 10)!.livre, false); // menos de 30 min
  assert.equal(proximosDias(30).length, 30);
});
