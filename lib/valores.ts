import { brl } from './format';
import type { Agendamento, AgendamentoStatus, DetalheAgendamento, ReembolsoResumo } from '@/types';

/**
 * O que as telas dizem sobre dinheiro: quanto já foi pago, quanto volta e por onde volta.
 * Fica num lugar só, com teste, porque um texto errado aqui é uma promessa errada para quem pagou.
 */

const cent = (v: number) => Math.round(v * 100) / 100;
const ENCERRADO: AgendamentoStatus[] = ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'];

/** Uma devolução em duas partes: `valor` volta no Pix de origem e `valor_credito` volta como crédito. */
export function partesDevolucao(r: Pick<ReembolsoResumo, 'valor' | 'valor_credito'>) {
  return { pix: cent(r.valor), credito: cent(r.valor_credito), total: cent(r.valor + r.valor_credito) };
}

/**
 * Quanto a pessoa pagou neste treino (`total`), quanto disso foi com crédito e quanto ainda não voltou
 * (`guardado`). Um Pix aberto não conta: `meu_valor` do treino inclui o que ainda está sendo pago.
 */
export function pagoNoTreino(d: Pick<DetalheAgendamento, 'meus_pagamentos' | 'meus_reembolsos'>) {
  const pagos = d.meus_pagamentos.filter((p) => p.status === 'pago');
  const total = cent(pagos.reduce((s, p) => s + p.valor, 0));
  const voltou = d.meus_reembolsos.reduce((s, r) => s + partesDevolucao(r).total, 0);
  return { total, credito: cent(pagos.reduce((s, p) => s + p.valor_credito, 0)), guardado: Math.max(cent(total - voltou), 0) };
}

/** Valor do cartão do treino e a legenda dele. Só diz "pago" quando o Pix caiu. */
export function valorDoCartao(a: Agendamento): { valor: number; legenda: string } {
  const encerrado = ENCERRADO.includes(a.status);
  if (a.papel === 'personal') {
    if (a.liberado) return { valor: a.repasse, legenda: 'liberado' };
    return { valor: encerrado ? a.repasse : a.repasse || cent(a.valor * 0.85), legenda: 'seu repasse' };
  }
  const valor = a.meu_valor || a.valor_por_pessoa || a.valor;
  if (a.status === 'pendente_pagamento') return { valor, legenda: 'falta pagar' };
  if (encerrado || a.minha_parte === 'cancelada' || a.minha_parte === 'reembolsada') {
    if (a.meu_valor <= 0) return { valor, legenda: 'não foi pago' };
    if (a.meu_reembolso >= a.meu_valor) return { valor, legenda: 'devolvido' };
    if (a.meu_reembolso > 0) return { valor, legenda: `${Math.round((a.meu_reembolso / a.meu_valor) * 100)}% devolvido` };
  }
  if (a.participantes > 1) return { valor, legenda: a.modo_pagamento === 'organizador' ? 'turma toda' : 'sua parte' };
  return { valor, legenda: 'pago' };
}

/** O que dizer logo depois de cancelar. `pago` é o que a pessoa tinha guardado antes de cancelar. */
export function avisoCancelamento({ personal, pago, devolvido }: { personal: boolean; pago: number; devolvido: number }) {
  if (personal) return devolvido > 0 ? `Treino cancelado. Quem pagou recebe ${brl(devolvido)} de volta.` : 'Treino cancelado. O horário está livre na sua agenda.';
  if (devolvido > 0) return `Pronto, cancelado. Você recebe ${brl(devolvido)} de volta.`;
  return pago > 0 ? 'Pronto, cancelado. Em cima da hora, o valor não volta.' : 'Pronto, cancelado. Nada foi cobrado.';
}
