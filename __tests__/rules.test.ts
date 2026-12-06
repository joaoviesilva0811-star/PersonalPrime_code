import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dividirValor, previewRepasse, reembolsoCancelamentoAluno, reembolsoCancelamentoPersonal,
  personalAusente, distanciaMetros, dentroDoRaio, expiracaoReserva, reservaExpirada,
  expiracaoCompartilhamento, senhaForte, validarCPF, validarCREF, validarTelefoneBR,
  formatarTelefone, chaveDia, gerarSlots, proximosDias,
} from '../lib/rules';

test('RN04 divisão arredonda para cima no centavo', () => {
  assert.equal(dividirValor(100, 3), 33.34);
  assert.equal(dividirValor(100, 4), 25);
  assert.equal(dividirValor(120, 1), 120);
  assert.equal(dividirValor(80, 2), 40);
  assert.equal(dividirValor(100, 9), 25); // limitado a 4 participantes (RN14)
});

test('RN03 comissão 15% / repasse 85%', () => {
  assert.deepEqual(previewRepasse(200), { personal: 170, plataforma: 30 });
});

test('RN05/06 reembolso do aluno', () => {
  const agora = new Date('2026-01-10T10:00:00');
  assert.equal(reembolsoCancelamentoAluno(100, new Date('2026-01-10T12:00:00'), agora).valor, 100);
  assert.equal(reembolsoCancelamentoAluno(100, new Date('2026-01-10T11:59:00'), agora).valor, 50);
  assert.equal(reembolsoCancelamentoAluno(100, new Date('2026-01-10T09:00:00'), agora).valor, 50);
});

test('RN07 personal cancela = reembolso total', () => {
  assert.equal(reembolsoCancelamentoPersonal(90).valor, 90);
});

test('RN08 tolerância de 15 min', () => {
  const ini = new Date('2026-01-10T10:00:00');
  assert.equal(personalAusente(ini, null, new Date('2026-01-10T10:14:00')), false);
  assert.equal(personalAusente(ini, null, new Date('2026-01-10T10:16:00')), true);
  assert.equal(personalAusente(ini, new Date('2026-01-10T10:05:00'), new Date('2026-01-10T10:30:00')), false);
});

test('RN09 check-in a 50m', () => {
  const p = { latitude: -23.5614, longitude: -46.6559 };
  const perto = { latitude: -23.56165, longitude: -46.6559 }; // ~28 m
  const longe = { latitude: -23.5625, longitude: -46.6559 }; // ~120 m
  assert.ok(distanciaMetros(p, perto) < 50);
  assert.ok(dentroDoRaio(perto, p));
  assert.ok(!dentroDoRaio(longe, p));
});

test('RN11/RN13 expirações', () => {
  const t = new Date('2026-01-10T10:00:00Z');
  assert.equal(expiracaoReserva(t).getTime() - t.getTime(), 15 * 60_000);
  assert.equal(expiracaoCompartilhamento(t).getTime() - t.getTime(), 4 * 3_600_000);
  assert.equal(reservaExpirada(new Date(t.getTime() - 1), t), true);
  assert.equal(reservaExpirada(new Date(t.getTime() + 1000), t), false);
});

test('senha forte', () => {
  assert.equal(senhaForte('abc').ok, false);
  assert.equal(senhaForte('Senha@123').ok, true);
  assert.equal(senhaForte('senha@123').maiuscula, false);
});

test('CPF / CREF / telefone', () => {
  assert.equal(validarCPF('529.982.247-25'), true);
  assert.equal(validarCPF('111.111.111-11'), false);
  assert.equal(validarCPF('529.982.247-24'), false);
  assert.equal(validarCREF('012345-G/SP'), true);
  assert.equal(validarCREF('12345'), false);
  assert.equal(validarTelefoneBR('(11) 98765-4321'), true);
  assert.equal(validarTelefoneBR('1198765'), false);
  assert.equal(formatarTelefone('11987654321'), '(11) 98765-4321');
});

test('datas locais e slots', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  const dia = new Date(2026, 5, 10);
  const agora = new Date(2026, 5, 10, 9, 30);
  const slots = gerarSlots(dia, [new Date(2026, 5, 10, 14, 0)], agora);
  assert.equal(slots.find((s) => s.hora === 8)!.livre, false); // passou
  assert.equal(slots.find((s) => s.hora === 10)!.livre, true);
  assert.equal(slots.find((s) => s.hora === 14)!.livre, false); // ocupado
  assert.equal(proximosDias(30).length, 30);
});
