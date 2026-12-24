/**
 * A jornada do aluno até o primeiro treino e o que o mantém treinando. Regras puras (sem React e
 * sem rede), testadas em __tests__/jornada.test.ts. Tudo sai dos treinos reais da pessoa.
 */
import type { Agendamento, PersonalResumo } from '@/types';

/**
 * - nenhuma: ainda não marcou (ou o que marcou venceu ou foi cancelado): o app chama para a 1ª aula.
 * - pagar: escolheu o horário e falta o Pix.
 * - marcada: a primeira aula está marcada.
 * - feita: já treinou pelo menos uma vez.
 */
export type Etapa = 'nenhuma' | 'pagar' | 'marcada' | 'feita';

type Treino = Pick<Agendamento, 'status' | 'inicio'>;
const MARCADO = ['confirmado', 'aguardando_grupo', 'em_andamento'];

export function etapaDe(lista: Treino[]): Etapa {
  if (lista.some((a) => a.status === 'concluido')) return 'feita';
  if (lista.some((a) => MARCADO.includes(a.status))) return 'marcada';
  if (lista.some((a) => a.status === 'pendente_pagamento')) return 'pagar';
  return 'nenhuma';
}

/** O próximo treino marcado, contando o que está em andamento. */
export function proximoTreino<T extends Treino>(lista: T[]): T | null {
  return lista.filter((a) => MARCADO.includes(a.status)).sort((a, b) => a.inicio.localeCompare(b.inicio))[0] ?? null;
}

const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Segunda-feira da semana de uma data. */
export function segunda(d: Date): Date {
  const x = dia(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export interface DiaSemana { letra: string; data: Date; feito: boolean; marcado: boolean; hoje: boolean; passou: boolean }
const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** Os sete dias da semana atual, de segunda a domingo, com o que foi treinado e o que está marcado. */
export function semanaDe(lista: Treino[], agora = new Date()): DiaSemana[] {
  const ini = segunda(agora), hoje = dia(agora).getTime();
  return LETRAS.map((letra, i) => {
    const data = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i);
    const t = data.getTime();
    const doDia = lista.filter((a) => dia(new Date(a.inicio)).getTime() === t);
    return {
      letra, data, hoje: t === hoje, passou: t < hoje,
      feito: doDia.some((a) => a.status === 'concluido'),
      marcado: doDia.some((a) => MARCADO.includes(a.status)),
    };
  });
}

/**
 * Semanas seguidas com pelo menos um treino concluído. A semana atual ainda sem treino não quebra a
 * sequência: ela só conta quando o treino acontece.
 */
export function sequencia(lista: Treino[], agora = new Date()): number {
  const semanas = new Set(lista.filter((a) => a.status === 'concluido').map((a) => segunda(new Date(a.inicio)).getTime()));
  const s = segunda(agora);
  if (!semanas.has(s.getTime())) s.setDate(s.getDate() - 7);
  let n = 0;
  while (semanas.has(s.getTime())) { n++; s.setDate(s.getDate() - 7); }
  return n;
}

export type Motivo = 'perto' | 'nota' | 'preco';
export interface Escolha { p: PersonalResumo; d: number; motivos: Motivo[] }

/**
 * Até `max` sugestões com o motivo real de cada uma: a mais perto, a mais bem avaliada e a de menor
 * preço. Quem ganha em mais de um critério vem antes; sobrando lugar, entram os seguintes mais próximos.
 */
export function escolhas(itens: { p: PersonalResumo; d: number }[], max = 3): Escolha[] {
  if (!itens.length) return [];
  const menor = <T,>(l: T[], f: (x: T) => number) => l.reduce((a, b) => (f(b) < f(a) ? b : a));
  const perto = menor(itens, (x) => x.d);
  const avaliados = itens.filter((x) => x.p.total_avaliacoes > 0);
  const nota = avaliados.length ? avaliados.reduce((a, b) => (b.p.rating > a.p.rating || (b.p.rating === a.p.rating && b.p.total_avaliacoes > a.p.total_avaliacoes) ? b : a)) : null;
  // com um só preço na lista, "menor preço" não diz nada
  const preco = itens.some((x) => x.p.preco_hora !== itens[0].p.preco_hora) ? menor(itens, (x) => x.p.preco_hora) : null;
  const out: Escolha[] = [];
  const add = (x: { p: PersonalResumo; d: number } | null, m: Motivo) => {
    if (!x) return;
    const j = out.find((e) => e.p.id === x.p.id);
    if (j) j.motivos.push(m); else out.push({ ...x, motivos: [m] });
  };
  add(nota, 'nota'); add(perto, 'perto'); add(preco, 'preco');
  out.sort((a, b) => b.motivos.length - a.motivos.length);
  for (const x of [...itens].sort((a, b) => a.d - b.d)) {
    if (out.length >= max) break;
    if (!out.some((e) => e.p.id === x.p.id)) out.push({ ...x, motivos: [] });
  }
  return out.slice(0, max);
}

// ── personal: o que falta para receber alunos ──
export type ItemPerfil = 'telefone' | 'foto' | 'regiao' | 'galeria' | 'pix' | 'cref';
/** Ponto do mapa que o banco dá a todo personal novo (Av. Paulista), até ele marcar o próprio. */
const PONTO_INICIAL = { latitude: -23.5614, longitude: -46.6559 };

export function regiaoMarcada(p: { latitude: number; longitude: number }): boolean {
  const igual = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const inicial = igual(p.latitude, PONTO_INICIAL.latitude) && igual(p.longitude, PONTO_INICIAL.longitude);
  return !inicial && !(igual(p.latitude, 0) && igual(p.longitude, 0));
}

/** O preparo do perfil, na ordem em que vale a pena fazer. Só o CREF depende da nossa equipe. */
export function preparoDoPerfil(x: { telefone: boolean; foto: boolean; fotos: number; latitude: number; longitude: number; pix: boolean; cref: boolean }): { id: ItemPerfil; feito: boolean }[] {
  return [
    { id: 'telefone', feito: x.telefone },
    { id: 'foto', feito: x.foto },
    { id: 'regiao', feito: regiaoMarcada(x) },
    { id: 'galeria', feito: x.fotos > 0 },
    { id: 'pix', feito: x.pix },
    { id: 'cref', feito: x.cref },
  ];
}
