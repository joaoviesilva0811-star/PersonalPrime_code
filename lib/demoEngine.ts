/**
 * Prévia offline (EXPO_PUBLIC_PREVIEW=1) e testes: as mesmas regras das funções do banco
 * (supabase/migrations/20261208120000_pagamento_protegido.sql), rodando em memória.
 * Cada função recebe o banco da prévia e o id de quem chama, como auth.uid() no servidor.
 */
import type {
  AgendamentoStatus, Agendamento, Avaliacao, Bloqueado, Carteira, ChavePixTipo, Convite, Creditos, DetalheAgendamento,
  EntradaGrupo, Finalidade, InicioTreino, LatLng, LocalTipo, Mensagem, ModoPagamento, MotivoContestacao, Parq,
  PersonalResumo, ResultadoContestacao, StatusContestacao, StatusCota, TipoLancamento,
} from '@/types';
import { MOCK_PERSONALS } from '@/lib/mockPersonals';
import { CHECKIN_RAIO_M, distanciaMetros, normalizarConvite, validarChavePix, validarCPF } from '@/lib/rules';

// ───────────────────────── modelo ─────────────────────────
export interface PerfilDemo { id: string; nome: string; avatar_url: string; role: 'aluno' | 'personal'; telefoneVerificado: boolean }
export interface AgDemo {
  id: string; aluno_id: string; personal_id: string; inicio: string; fim: string; valor: number; preco_base: number; preco_extra: number;
  participantes: number; status: AgendamentoStatus; local_tipo: LocalTipo; local_nome: string; ponto_latitude: number; ponto_longitude: number;
  priv: { local_nome: string | null; latitude: number; longitude: number };
  codigo: string; tentativas: number; bloqueado_ate: string | null;
  checkin_aluno_em: string | null; checkin_personal_em: string | null; iniciado_em: string | null; finalizado_em: string | null;
  expira_em: string | null; modo_pagamento: ModoPagamento; grupo_ate: string | null; convite_token: string | null;
  motivo_cancelamento: string | null; cancelado_em: string | null; created_at: string;
}
export interface CotaDemo {
  id: string; agendamento_id: string; tipo: 'vaga' | 'ajuste'; numero: number | null; participante_id: string | null; pagador_id: string | null;
  pagamento_id: string | null; valor: number; status: StatusCota; reservada_ate: string | null; pago_em: string | null; cancelada_em: string | null;
  reembolso: number; retido: number | null; liberar_em: string | null; liberada_em: string | null; confirmada_em: string | null;
  contestada_em: string | null; criado_em: string;
}
export interface PagDemo {
  id: string; agendamento_id: string; pagador_id: string; finalidade: Finalidade; valor: number; valor_credito: number;
  status: 'pendente' | 'pago' | 'expirado' | 'cancelado'; codigo_pix: string | null; expira_em: string; pago_em: string | null; criado_em: string;
}
export interface ReembDemo {
  id: string; agendamento_id: string; pagamento_id: string; cota_id: string | null; beneficiario_id: string; valor: number; valor_credito: number;
  motivo: string; status: 'pendente' | 'processando' | 'concluido' | 'falhou'; criado_em: string; concluido_em: string | null;
}
export interface CreditoDemo { id: string; aluno_id: string; valor: number; saldo: number; motivo: string; agendamento_id: string | null; expira_em: string; criado_em: string }
export interface LancDemo { id: string; personal_id: string; tipo: TipoLancamento; valor: number; bruto: number | null; taxa: number | null; agendamento_id: string | null; cota_id: string | null; saque_id: string | null; descricao: string; criado_em: string }
export interface SaqueDemo { id: string; personal_id: string; valor: number; status: 'solicitado' | 'pago' | 'recusado'; chave_pix_mascarada: string; solicitado_em: string; processado_em: string | null }
export interface ContestDemo { id: string; agendamento_id: string; autor_id: string; motivo: MotivoContestacao; descricao: string | null; status: StatusContestacao; congela: boolean; resposta: string | null; criado_em: string; resolvido_em: string | null }
export interface ParqDemo { respostas: boolean[]; liberacao_medica: boolean; observacoes: string | null; consentido_em: string; valido_ate: string; atualizado_em: string }

export interface DemoDB {
  perfis: Record<string, PerfilDemo>;
  personals: PersonalResumo[];
  ags: AgDemo[];
  cotas: CotaDemo[];
  pags: PagDemo[];
  reembs: ReembDemo[];
  creditos: CreditoDemo[];
  lancs: LancDemo[];
  saques: SaqueDemo[];
  contests: ContestDemo[];
  parq: Record<string, ParqDemo>;
  avaliacoes: Avaliacao[];
  bloqueios: { autor_id: string; bloqueado_id: string; criado_em: string }[];
  denuncias: { id: string; agendamento_id: string | null; autor_id: string; denunciado_id: string; motivo: string; descricao: string | null }[];
  recebimento: Record<string, { titular: string; cpf: string; chave_tipo: ChavePixTipo; chave: string }>;
  ocorrencias: { personal_id: string; agendamento_id: string; tipo: 'ausencia' | 'cancelamento_tardio'; criado_em: string }[];
  mensagens: Record<string, Mensagem[]>;
  sosEventos: { id: string; agendamento_id: string; latitude: number; longitude: number; criado_em: string }[];
  compartilhamentos: { token: string; agendamento_id: string; expira_em: string }[];
  favoritos: string[];
}

// ───────────────────────── utilidades ─────────────────────────
let relogio = () => Date.now();
/** Testes fixam o relógio. */
export function definirRelogio(f: () => number) { relogio = f; }
export const agora = () => relogio();

const MIN = 60_000;
const HORA = 3_600_000;
const DIA = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const ms = (s?: string | null) => (s ? new Date(s).getTime() : NaN);
const cent = (v: number) => Math.round(v * 100) / 100;
const soma = (xs: number[]) => cent(xs.reduce((t, x) => t + x, 0));
let seq = 0;
export const novoId = () => `${Math.random().toString(36).slice(2, 8)}${(++seq).toString(36)}${Date.now().toString(36).slice(-3)}`;
const falha = (m: string): never => { throw new Error(m); };
const primeiroNome = (n?: string | null) => (n ?? '').split(' ')[0] || 'Convidado';

const OCUPA: AgendamentoStatus[] = ['pendente_pagamento', 'aguardando_grupo', 'confirmado', 'em_andamento', 'concluido', 'nao_compareceu'];
const CHAT: AgendamentoStatus[] = ['aguardando_grupo', 'confirmado', 'em_andamento', 'concluido', 'nao_compareceu'];
const DEPOIS_DO_PAGAMENTO: AgendamentoStatus[] = ['confirmado', 'em_andamento', 'concluido', 'nao_compareceu'];

const novoCodigo = () => String(Math.floor(Math.random() * 10_000)).padStart(4, '0');
const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const novoConvite = () => Array.from({ length: 8 }, () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]).join('');
const pixFicticio = (id: string, valor: number) =>
  `00020126580014BR.GOV.BCB.PIX0136pp-${id.slice(0, 20)}520400005303986540${String(valor.toFixed(2)).length}${valor.toFixed(2)}5802BR5913PERSONAL PRIME6009SAO PAULO62070503***6304`;

function personal(db: DemoDB, id: string) { return db.personals.find((p) => p.id === id) ?? falha('Personal não encontrado.'); }
function treino(db: DemoDB, id: string) { return db.ags.find((a) => a.id === id) ?? falha('Treino não encontrado.'); }
const cotasDe = (db: DemoDB, agId: string) => db.cotas.filter((c) => c.agendamento_id === agId);
const ePersonalDo = (db: DemoDB, a: AgDemo, uid: string) => personal(db, a.personal_id).profile_id === uid;
const participantePago = (db: DemoDB, a: AgDemo, uid: string) =>
  db.cotas.some((c) => c.agendamento_id === a.id && c.status === 'paga' && (c.participante_id === uid || c.pagador_id === uid));
export const ehParticipante = (db: DemoDB, a: AgDemo, uid: string) =>
  a.aluno_id === uid || ePersonalDo(db, a, uid) || db.cotas.some((c) => c.agendamento_id === a.id && c.participante_id === uid && !!c.pago_em);
export const podeConversar = (db: DemoDB, a: AgDemo, uid: string) =>
  CHAT.includes(a.status) && (a.aluno_id === uid || ePersonalDo(db, a, uid) || db.cotas.some((c) => c.agendamento_id === a.id && c.participante_id === uid && c.status === 'paga'));

function parqValido(db: DemoDB, uid: string) {
  const p = db.parq[uid];
  return !!p && ms(p.valido_ate) > agora() && (!p.respostas.some(Boolean) || p.liberacao_medica);
}
export const bloqueadoEntre = (db: DemoDB, a: string, b: string) =>
  db.bloqueios.some((x) => (x.autor_id === a && x.bloqueado_id === b) || (x.autor_id === b && x.bloqueado_id === a));

function saldoCreditos(db: DemoDB, uid: string) {
  const s = soma(db.creditos.filter((c) => c.aluno_id === uid && ms(c.expira_em) > agora()).map((c) => c.saldo));
  const reservado = soma(db.pags.filter((g) => g.pagador_id === uid && g.status === 'pendente' && ms(g.expira_em) > agora()).map((g) => g.valor_credito));
  return Math.max(cent(s - reservado), 0);
}

function consumirCreditos(db: DemoDB, uid: string, valor: number) {
  let resta = valor;
  const lista = db.creditos.filter((c) => c.aluno_id === uid && c.saldo > 0 && ms(c.expira_em) > agora() - HORA).sort((a, b) => ms(a.expira_em) - ms(b.expira_em));
  for (const c of lista) {
    if (resta <= 0) break;
    const uso = Math.min(c.saldo, resta);
    c.saldo = cent(c.saldo - uso);
    resta = cent(resta - uso);
  }
  return cent(valor - resta);
}

function devolver(db: DemoDB, pagId: string | null, cotaId: string | null, valor: number, motivo: string) {
  if (!valor || valor <= 0 || !pagId) return;
  const pg = db.pags.find((g) => g.id === pagId);
  if (!pg) return;
  const ja = soma(db.reembs.filter((r) => r.pagamento_id === pg.id).map((r) => r.valor));
  const pix = Math.min(valor, Math.max(cent(pg.valor - pg.valor_credito - ja), 0));
  const cred = cent(valor - pix);
  db.reembs.push({
    id: novoId(), agendamento_id: pg.agendamento_id, pagamento_id: pg.id, cota_id: cotaId, beneficiario_id: pg.pagador_id, valor: pix, valor_credito: cred,
    motivo, status: pix > 0 ? 'pendente' : 'concluido', criado_em: iso(agora()), concluido_em: pix > 0 ? null : iso(agora()),
  });
  if (cred > 0) {
    db.creditos.push({ id: novoId(), aluno_id: pg.pagador_id, valor: cred, saldo: cred, motivo: 'estorno_credito', agendamento_id: pg.agendamento_id, expira_em: iso(agora() + 90 * DIA), criado_em: iso(agora()) });
  }
}

function reembolsarCota(db: DemoDB, c: CotaDemo, pct: number, motivo: string) {
  if (c.status === 'cancelada' || c.status === 'reembolsada') return 0;
  if (c.status !== 'paga') { c.status = 'cancelada'; c.cancelada_em = iso(agora()); c.reservada_ate = null; return 0; }
  if (c.liberada_em) falha('Esta parte já foi liberada ao personal.');
  const ree = cent(c.valor * pct);
  c.status = ree >= c.valor ? 'reembolsada' : 'cancelada';
  c.cancelada_em = iso(agora());
  c.reembolso = ree;
  c.retido = cent(c.valor - ree);
  devolver(db, c.pagamento_id, c.id, ree, motivo);
  return ree;
}

function liberarCota(db: DemoDB, c: CotaDemo) {
  if (c.liberada_em || !c.pago_em) return;
  if (c.status === 'paga' && c.contestada_em) return;
  const bruto = c.status === 'paga' ? c.valor : c.retido ?? 0;
  c.liberada_em = iso(agora());
  if (bruto <= 0 || db.lancs.some((l) => l.cota_id === c.id)) return;
  const a = treino(db, c.agendamento_id);
  const liq = cent(bruto * 0.85);
  const tipo: TipoLancamento = c.status !== 'paga' ? 'cancelamento' : a.status === 'nao_compareceu' ? 'ausencia_aluno' : 'treino';
  db.lancs.push({
    id: novoId(), personal_id: a.personal_id, tipo, valor: liq, bruto, taxa: cent(bruto - liq), agendamento_id: a.id, cota_id: c.id, saque_id: null,
    descricao: tipo === 'treino' ? 'Treino concluído' : tipo === 'ausencia_aluno' ? 'Aluno não compareceu' : 'Cancelamento em cima da hora',
    criado_em: iso(agora()),
  });
}

function registrarOcorrencia(db: DemoDB, personalId: string, agId: string, tipo: 'ausencia' | 'cancelamento_tardio') {
  db.ocorrencias.push({ personal_id: personalId, agendamento_id: agId, tipo, criado_em: iso(agora()) });
  if (db.ocorrencias.filter((o) => o.personal_id === personalId && ms(o.criado_em) > agora() - 30 * DIA).length >= 3) {
    const p = personal(db, personalId);
    p.suspenso_ate = iso(Math.max(ms(p.suspenso_ate) || agora(), agora() + 7 * DIA));
    p.disponivel = false;
    p.sinal_verde_ativo = false;
  }
}

function creditarPagadores(db: DemoDB, agId: string, motivo: string) {
  const pagadores = new Set(cotasDe(db, agId).filter((c) => c.status === 'paga' && c.pagador_id).map((c) => c.pagador_id as string));
  for (const p of pagadores) {
    db.creditos.push({ id: novoId(), aluno_id: p, valor: 10, saldo: 10, motivo, agendamento_id: agId, expira_em: iso(agora() + 90 * DIA), criado_em: iso(agora()) });
  }
}

function encerrarComReembolso(db: DemoDB, a: AgDemo, status: AgendamentoStatus, motivo: string) {
  let total = 0;
  for (const c of cotasDe(db, a.id).filter((c) => ['aberta', 'reservada', 'paga'].includes(c.status)).sort((x, y) => ms(x.criado_em) - ms(y.criado_em))) {
    total += reembolsarCota(db, c, 1, motivo);
  }
  db.pags.filter((g) => g.agendamento_id === a.id && g.status === 'pendente').forEach((g) => { g.status = 'cancelado'; });
  a.status = status;
  a.motivo_cancelamento = motivo;
  a.cancelado_em = iso(agora());
  return cent(total);
}

/** Treinos concluídos do personal (na prévia, o histórico do catálogo mais os treinos simulados). */
export function treinosConcluidos(db: DemoDB, personalId: string, exceto?: string) {
  const base = db.personals.find((p) => p.id === personalId)?.treinos_concluidos ?? 0;
  return base + db.ags.filter((x) => x.personal_id === personalId && x.status === 'concluido' && x.id !== exceto).length;
}

function agendarLiberacao(db: DemoDB, a: AgDemo) {
  const quando = iso(agora() + (treinosConcluidos(db, a.personal_id, a.id) < 5 ? 48 : 24) * HORA);
  cotasDe(db, a.id).filter((c) => c.status === 'paga' && !c.liberada_em && !c.liberar_em).forEach((c) => { c.liberar_em = quando; });
  return quando;
}

function expirarReservasVencidas(db: DemoDB) {
  for (const a of db.ags.filter((x) => x.status === 'pendente_pagamento' && ms(x.expira_em) <= agora())) {
    cotasDe(db, a.id).filter((c) => c.status === 'aberta' || c.status === 'reservada').forEach((c) => { c.status = 'cancelada'; c.cancelada_em = iso(agora()); c.reservada_ate = null; });
    db.pags.filter((g) => g.agendamento_id === a.id && g.status === 'pendente').forEach((g) => { g.status = 'expirado'; });
    a.status = 'expirado';
    a.motivo_cancelamento = 'sem_pagamento';
    a.cancelado_em = iso(agora());
  }
}

function aplicarReducao(db: DemoDB, a: AgDemo) {
  cotasDe(db, a.id).filter((c) => c.tipo === 'vaga' && (c.status === 'aberta' || c.status === 'reservada')).forEach((c) => { c.status = 'cancelada'; c.cancelada_em = iso(agora()); c.reservada_ate = null; });
  db.pags.filter((g) => g.agendamento_id === a.id && g.status === 'pendente' && (g.finalidade === 'minha_cota' || g.finalidade === 'cobrir')).forEach((g) => { g.status = 'cancelado'; });
  const pagas = cotasDe(db, a.id).filter((c) => c.status === 'paga');
  a.participantes = Math.max(pagas.filter((c) => c.tipo === 'vaga').length, 1);
  a.valor = soma(pagas.map((c) => c.valor));
  a.status = 'confirmado';
}

function desfazerCobranca(db: DemoDB, pagId: string) {
  db.pags.filter((g) => g.id === pagId && g.status === 'pendente').forEach((g) => { g.status = 'cancelado'; });
  db.cotas.filter((c) => c.pagamento_id === pagId && c.status === 'reservada' && c.tipo === 'ajuste').forEach((c) => { c.status = 'cancelada'; c.cancelada_em = iso(agora()); c.reservada_ate = null; });
  db.cotas.filter((c) => c.pagamento_id === pagId && c.status === 'reservada' && c.tipo === 'vaga' && !c.participante_id)
    .forEach((c) => { c.status = 'aberta'; c.pagador_id = null; c.pagamento_id = null; c.reservada_ate = null; });
}

function conferirLocal(a: AgDemo, pos: LatLng | null, acao: string) {
  if (!pos) falha(`Ative a localização para ${acao}.`);
  const d = Math.round(distanciaMetros(pos as LatLng, { latitude: a.priv.latitude, longitude: a.priv.longitude }));
  if (d > CHECKIN_RAIO_M) falha(`Você está a ${d} m do ponto combinado. Chegue a até ${CHECKIN_RAIO_M} m para ${acao}.`);
}

/** Valor ainda devido pelo organizador para reduzir o grupo ao número de pagos. */
function valorReducao(db: DemoDB, a: AgDemo) {
  const pagas = cotasDe(db, a.id).filter((c) => c.status === 'paga');
  const m = pagas.filter((c) => c.tipo === 'vaga').length;
  return Math.max(cent(a.preco_base + a.preco_extra * (Math.max(m, 1) - 1) - soma(pagas.map((c) => c.valor))), 0);
}

// ───────────────────────── reserva e convite ─────────────────────────
export interface NovaReserva {
  personalId: string; inicio: string; participantes: number; local_tipo: LocalTipo; local_nome: string; lat: number; lng: number; modo: ModoPagamento;
}

export function criarAgendamento(db: DemoDB, uid: string, r: NovaReserva): string {
  const eu = db.perfis[uid];
  if (!eu) falha('Faça login para agendar.');
  if (eu.role !== 'aluno') falha('Apenas alunos podem agendar.');
  if (!eu.telefoneVerificado) falha('Confirme seu telefone por SMS para agendar.');
  if (!parqValido(db, uid)) falha('Responda o questionário de saúde (PAR-Q) antes de agendar.');
  const n = Math.min(Math.max(Math.floor(r.participantes || 1), 1), 4);
  const modo: ModoPagamento = r.modo === 'individual' && n > 1 ? 'individual' : 'organizador';
  const nome = r.local_nome.trim() || null;
  if (!['academia', 'parque', 'domicilio'].includes(r.local_tipo)) falha('Escolha onde será o treino.');
  if (r.local_tipo === 'domicilio' && (nome?.length ?? 0) < 6) falha('Informe o endereço do treino.');
  const ini = Math.floor(ms(r.inicio) / MIN) * MIN;
  if (ini < agora() + 30 * MIN) falha('Escolha um horário com pelo menos 30 minutos de antecedência.');
  if (ini > agora() + 60 * DIA) falha('Agende com até 60 dias de antecedência.');
  if (modo === 'individual' && ini < agora() + 90 * MIN) falha('Para cada pessoa pagar a sua parte, agende com pelo menos 1h30 de antecedência.');
  const p = personal(db, r.personalId);
  if (p.cref_validado === false || (p.suspenso_ate && ms(p.suspenso_ate) > agora())) falha('Este personal não está disponível para agendamentos.');
  if (p.profile_id === uid) falha('Você não pode agendar consigo mesmo.');
  if (bloqueadoEntre(db, uid, p.profile_id)) falha('Não é possível agendar com este personal.');
  expirarReservasVencidas(db);
  const fim = ini + HORA;
  if (db.ags.some((a) => a.personal_id === p.id && OCUPA.includes(a.status) && ms(a.inicio) < fim && ms(a.fim) > ini)) {
    falha('Esse horário acabou de ser reservado. Escolha outro.');
  }
  const valor = cent(p.preco_hora + p.preco_pessoa_extra * (n - 1));
  const id = novoId();
  const casa = r.local_tipo === 'domicilio';
  db.ags.push({
    id, aluno_id: uid, personal_id: p.id, inicio: iso(ini), fim: iso(fim), valor, preco_base: p.preco_hora, preco_extra: p.preco_pessoa_extra,
    participantes: n, status: 'pendente_pagamento', local_tipo: r.local_tipo, local_nome: casa ? 'Endereço do aluno' : nome ?? '',
    ponto_latitude: casa ? Math.round(r.lat * 100) / 100 : r.lat, ponto_longitude: casa ? Math.round(r.lng * 100) / 100 : r.lng,
    priv: { local_nome: nome, latitude: r.lat, longitude: r.lng }, codigo: novoCodigo(), tentativas: 0, bloqueado_ate: null,
    checkin_aluno_em: null, checkin_personal_em: null, iniciado_em: null, finalizado_em: null, expira_em: iso(agora() + 30 * MIN),
    modo_pagamento: modo, grupo_ate: modo === 'individual' ? iso(Math.min(agora() + 2 * HORA, ini - HORA)) : null,
    convite_token: modo === 'individual' ? novoConvite() : null, motivo_cancelamento: null, cancelado_em: null, created_at: iso(agora()),
  });
  const base = { agendamento_id: id, tipo: 'vaga' as const, pagamento_id: null, pago_em: null, cancelada_em: null, reembolso: 0, retido: null, liberar_em: null, liberada_em: null, confirmada_em: null, contestada_em: null, criado_em: iso(agora()) };
  if (modo === 'organizador') {
    db.cotas.push({ ...base, id: novoId(), numero: 1, participante_id: uid, pagador_id: uid, valor, status: 'reservada', reservada_ate: iso(agora() + 30 * MIN) });
  } else {
    const parte = Math.floor(Math.round((valor / n) * 1e6) / 1e4) / 100;
    db.cotas.push({ ...base, id: novoId(), numero: 1, participante_id: uid, pagador_id: uid, valor: cent(valor - parte * (n - 1)), status: 'reservada', reservada_ate: iso(agora() + 30 * MIN) });
    for (let k = 2; k <= n; k++) db.cotas.push({ ...base, id: novoId(), numero: k, participante_id: null, pagador_id: null, valor: parte, status: 'aberta', reservada_ate: null });
  }
  return id;
}

export function verConvite(db: DemoDB, uid: string, codigo: string): Convite {
  const a = db.ags.find((x) => x.convite_token === normalizarConvite(codigo)) ?? falha('Convite não encontrado. Confira o código.');
  const p = personal(db, a.personal_id);
  const cs = cotasDe(db, a.id);
  const abertas = cs.filter((c) => c.tipo === 'vaga' && c.status === 'aberta').length;
  const partes = cs.filter((c) => c.tipo === 'vaga' && (c.numero ?? 0) > 1).map((c) => c.valor);
  const minha = cs.find((c) => c.participante_id === uid && (c.status === 'reservada' || c.status === 'paga'));
  return {
    agendamento_id: a.id, codigo: a.convite_token ?? '', status: a.status, inicio: a.inicio, fim: a.fim, local_tipo: a.local_tipo,
    local_nome: a.local_tipo === 'domicilio' ? 'Casa do organizador (endereço liberado após o pagamento)' : a.local_nome,
    organizador: primeiroNome(db.perfis[a.aluno_id]?.nome), sou_organizador: a.aluno_id === uid, sou_personal: p.profile_id === uid,
    personal: { id: p.id, nome: p.nome, avatar_url: p.avatar_url, rating: p.rating, total_avaliacoes: p.total_avaliacoes },
    participantes: a.participantes, vagas_abertas: abertas, valor_por_pessoa: partes.length ? Math.min(...partes) : a.valor, valor_total: a.valor,
    grupo_ate: a.grupo_ate, minha_cota: minha ? { id: minha.id, status: minha.status, valor: minha.valor, reservada_ate: minha.reservada_ate } : null,
    aberto: a.status === 'aguardando_grupo' && ms(a.grupo_ate) > agora() && abertas > 0,
  };
}

export function entrarNoGrupo(db: DemoDB, uid: string, codigo: string): EntradaGrupo {
  const a = db.ags.find((x) => x.convite_token === normalizarConvite(codigo)) ?? falha('Convite não encontrado. Confira o código.');
  const pprof = personal(db, a.personal_id).profile_id;
  if (pprof === uid) falha('Você é o personal deste treino.');
  if (a.aluno_id === uid) falha('Você é o organizador deste treino.');
  const ja = cotasDe(db, a.id).find((c) => c.participante_id === uid && (c.status === 'reservada' || c.status === 'paga'));
  if (ja) return { agendamento_id: a.id, cota_id: ja.id, status: ja.status, valor: ja.valor, reservada_ate: ja.reservada_ate };
  if (a.status !== 'aguardando_grupo' || ms(a.grupo_ate) <= agora()) falha('Este convite não está mais aberto.');
  const eu = db.perfis[uid];
  if (!eu || eu.role !== 'aluno') falha('Entre com uma conta de aluno para participar.');
  if (!eu.telefoneVerificado) falha('Confirme seu telefone por SMS para participar.');
  if (!parqValido(db, uid)) falha('Responda o questionário de saúde (PAR-Q) antes de participar.');
  if (bloqueadoEntre(db, uid, pprof) || bloqueadoEntre(db, uid, a.aluno_id)) falha('Não é possível participar deste treino.');
  const c = cotasDe(db, a.id).filter((x) => x.tipo === 'vaga' && x.status === 'aberta').sort((x, y) => (x.numero ?? 0) - (y.numero ?? 0))[0]
    ?? falha('As vagas deste treino já foram preenchidas.');
  c.status = 'reservada';
  c.participante_id = uid;
  c.pagador_id = uid;
  c.reservada_ate = iso(Math.min(agora() + 30 * MIN, ms(a.grupo_ate)));
  return { agendamento_id: a.id, cota_id: c.id, status: c.status, valor: c.valor, reservada_ate: c.reservada_ate };
}

// ───────────────────────── pagamento ─────────────────────────
export interface PagamentoJson {
  pagamento_id: string; agendamento_id: string; finalidade: Finalidade; valor: number; valor_credito: number; valor_pix: number;
  status: PagDemo['status']; expira_em: string | null; codigo_pix: string | null; pago: boolean;
}
const pagamentoJson = (g: PagDemo): PagamentoJson => ({
  pagamento_id: g.id, agendamento_id: g.agendamento_id, finalidade: g.finalidade, valor: g.valor, valor_credito: g.valor_credito,
  valor_pix: cent(g.valor - g.valor_credito), status: g.status, expira_em: g.expira_em, codigo_pix: g.codigo_pix, pago: g.status === 'pago',
});

export function prepararPagamento(db: DemoDB, uid: string, agId: string, finalidade?: Finalidade | null): PagamentoJson {
  const a = treino(db, agId);
  let fin: Finalidade;
  if (finalidade === 'cobrir' || finalidade === 'reduzir') {
    if (a.aluno_id !== uid) falha('Só o organizador pode fechar o grupo.');
    if (a.status !== 'aguardando_grupo') falha('O grupo não está mais aguardando pagamentos.');
    fin = finalidade;
  } else if (a.aluno_id === uid && a.status === 'pendente_pagamento') fin = 'reserva';
  else fin = 'minha_cota';

  const aberta = db.pags.filter((g) => g.agendamento_id === a.id && g.pagador_id === uid && g.finalidade === fin && g.status === 'pendente' && ms(g.expira_em) > agora())
    .sort((x, y) => ms(y.criado_em) - ms(x.criado_em))[0];
  if (aberta) return pagamentoJson(aberta);
  if (fin === 'cobrir' || fin === 'reduzir') {
    db.pags.filter((g) => g.agendamento_id === a.id && g.pagador_id === uid && g.status === 'pendente' && (g.finalidade === 'cobrir' || g.finalidade === 'reduzir'))
      .forEach((g) => desfazerCobranca(db, g.id));
  }

  let ids: string[] = [];
  let valor = 0;
  let exp = 0;
  if (fin === 'reserva') {
    if (ms(a.expira_em) <= agora()) falha('O tempo para pagar acabou. Faça uma nova reserva.');
    const cs = cotasDe(db, a.id).filter((c) => c.pagador_id === uid && c.status === 'reservada');
    ids = cs.map((c) => c.id); valor = soma(cs.map((c) => c.valor)); exp = ms(a.expira_em);
  } else if (fin === 'minha_cota') {
    if (a.status !== 'aguardando_grupo') falha('Este treino não está mais recebendo pagamentos.');
    const cs = cotasDe(db, a.id).filter((c) => c.participante_id === uid && c.status === 'reservada' && ms(c.reservada_ate) > agora());
    if (!cs.length) falha('Sua vaga não está mais reservada. Abra o convite de novo.');
    ids = cs.map((c) => c.id); valor = soma(cs.map((c) => c.valor)); exp = Math.min(...cs.map((c) => ms(c.reservada_ate)));
  } else if (fin === 'cobrir') {
    cotasDe(db, a.id).filter((c) => c.tipo === 'vaga' && (c.status === 'aberta' || (c.status === 'reservada' && !c.participante_id && c.pagador_id === uid)))
      .forEach((c) => { c.status = 'reservada'; c.pagador_id = uid; c.reservada_ate = iso(agora() + 30 * MIN); });
    const cs = cotasDe(db, a.id).filter((c) => c.pagador_id === uid && c.status === 'reservada' && !c.participante_id && c.tipo === 'vaga');
    if (!cs.length) falha('Não há vagas em aberto para cobrir agora.');
    ids = cs.map((c) => c.id); valor = soma(cs.map((c) => c.valor)); exp = agora() + 30 * MIN;
  } else {
    if (!cotasDe(db, a.id).some((c) => c.tipo === 'vaga' && c.status === 'paga')) falha('Pague a sua parte antes de reduzir o grupo.');
    const d = valorReducao(db, a);
    if (d <= 0) {
      aplicarReducao(db, a);
      return { pagamento_id: '', agendamento_id: a.id, finalidade: 'reduzir', valor: 0, valor_credito: 0, valor_pix: 0, status: 'pago', expira_em: null, codigo_pix: null, pago: true };
    }
    const aj: CotaDemo = {
      id: novoId(), agendamento_id: a.id, tipo: 'ajuste', numero: null, participante_id: uid, pagador_id: uid, pagamento_id: null, valor: d, status: 'reservada',
      reservada_ate: iso(agora() + 30 * MIN), pago_em: null, cancelada_em: null, reembolso: 0, retido: null, liberar_em: null, liberada_em: null,
      confirmada_em: null, contestada_em: null, criado_em: iso(agora()),
    };
    db.cotas.push(aj);
    ids = [aj.id]; valor = d; exp = agora() + 30 * MIN;
  }
  if (!ids.length || valor <= 0) falha('Não há nada a pagar neste treino.');

  const cred = Math.min(saldoCreditos(db, uid), valor);
  const g: PagDemo = {
    id: novoId(), agendamento_id: a.id, pagador_id: uid, finalidade: fin, valor, valor_credito: cred, status: 'pendente', codigo_pix: null,
    expira_em: iso(exp), pago_em: null, criado_em: iso(agora()),
  };
  g.codigo_pix = pixFicticio(g.id, cent(valor - cred));
  db.pags.push(g);
  db.cotas.filter((c) => ids.includes(c.id)).forEach((c) => { c.pagamento_id = g.id; });
  if (cent(valor - cred) === 0) confirmarPagamento(db, g.id, 0);
  return pagamentoJson(g);
}

/** No servidor quem chama é o webhook do Pix; na prévia, o botão "Simular pagamento". */
export function confirmarPagamento(db: DemoDB, pagId: string, valorPago?: number | null): 'confirmado' | 'ja_confirmado' | 'devolvido' {
  const g = db.pags.find((x) => x.id === pagId) ?? falha('pagamento não encontrado');
  const a = treino(db, g.agendamento_id);
  if (g.status === 'pago') return 'ja_confirmado';
  const pix = cent(g.valor - g.valor_credito);
  if (valorPago != null && Math.abs(valorPago - pix) > 0.01) falha('valor divergente');
  g.status = 'pago';
  g.pago_em = iso(agora());
  const cred = g.valor_credito > 0 ? consumirCreditos(db, g.pagador_id, g.valor_credito) : 0;
  const recebido = cent(pix + cred);
  let aceito = 0;
  if (a.status === 'pendente_pagamento' || a.status === 'aguardando_grupo') {
    for (const c of db.cotas.filter((x) => x.pagamento_id === g.id && x.status === 'reservada')) {
      c.status = 'paga'; c.pago_em = iso(agora()); c.reservada_ate = null; aceito += c.valor;
    }
  }
  aceito = cent(aceito);
  if (aceito === 0) { devolver(db, g.id, null, recebido, 'pagamento_fora_do_prazo'); return 'devolvido'; }
  if (aceito < recebido) devolver(db, g.id, null, cent(recebido - aceito), 'pagamento_fora_do_prazo');

  if (g.finalidade === 'reduzir') {
    const aj = db.cotas.find((c) => c.pagamento_id === g.id && c.tipo === 'ajuste' && c.status === 'paga');
    if (aj) {
      const pagas = cotasDe(db, a.id).filter((c) => c.status === 'paga');
      const m = pagas.filter((c) => c.tipo === 'vaga').length;
      const outros = soma(pagas.filter((c) => c.id !== aj.id).map((c) => c.valor));
      const devido = Math.max(cent(a.preco_base + a.preco_extra * (Math.max(m, 1) - 1) - outros), 0);
      if (devido < aj.valor) {
        if (devido === 0) reembolsarCota(db, aj, 1, 'ajuste_desnecessario');
        else { const dif = cent(aj.valor - devido); aj.valor = devido; aj.reembolso = dif; devolver(db, g.id, aj.id, dif, 'ajuste_recalculado'); }
      }
    }
    aplicarReducao(db, a);
  } else if (a.modo_pagamento === 'organizador') {
    a.status = 'confirmado';
  } else {
    const abertas = cotasDe(db, a.id).filter((c) => c.tipo === 'vaga' && (c.status === 'aberta' || c.status === 'reservada')).length;
    a.status = abertas === 0 ? 'confirmado' : 'aguardando_grupo';
  }
  return 'confirmado';
}

export function statusPagamento(db: DemoDB, uid: string, pagId: string) {
  const g = db.pags.find((x) => x.id === pagId && x.pagador_id === uid);
  return g ? g.status : null;
}

// ───────────────────────── no dia do treino ─────────────────────────
export function fazerCheckin(db: DemoDB, uid: string, agId: string, pos: LatLng | null) {
  const a = treino(db, agId);
  const souPersonal = ePersonalDo(db, a, uid);
  if (!souPersonal && !participantePago(db, a, uid)) falha('Sem permissão.');
  if (a.status !== 'confirmado' && a.status !== 'em_andamento') falha('O treino não está confirmado.');
  if (agora() < ms(a.inicio) - 30 * MIN) falha('O check-in abre 30 minutos antes do treino.');
  if (agora() > ms(a.fim)) falha('O horário deste treino já terminou.');
  conferirLocal(a, pos, 'fazer o check-in');
  if (souPersonal) a.checkin_personal_em ??= iso(agora());
  else a.checkin_aluno_em ??= iso(agora());
}

export function meuCodigo(db: DemoDB, uid: string, agId: string, pos: LatLng | null): string {
  const a = treino(db, agId);
  if (!participantePago(db, a, uid)) falha('O código é mostrado a quem pagou o treino.');
  if (a.status === 'em_andamento') falha('O treino já começou.');
  if (a.status !== 'confirmado') falha('O treino não está confirmado.');
  if (agora() < ms(a.inicio) - 30 * MIN) falha('O código aparece 30 minutos antes do treino, no local.');
  if (agora() > ms(a.fim)) falha('O horário deste treino já terminou.');
  conferirLocal(a, pos, 'ver o código');
  a.checkin_aluno_em ??= iso(agora());
  return a.codigo;
}

export function iniciarTreino(db: DemoDB, uid: string, agId: string, codigo: string, pos: LatLng | null): InicioTreino {
  const a = treino(db, agId);
  if (!ePersonalDo(db, a, uid)) falha('Só o personal do treino pode iniciar.');
  if (a.status === 'em_andamento') return { ok: true, iniciado_em: a.iniciado_em };
  if (a.status !== 'confirmado') falha('O treino não está confirmado.');
  if (agora() < ms(a.inicio) - 30 * MIN) falha('O treino pode começar a partir de 30 minutos antes do horário.');
  if (agora() > ms(a.fim)) falha('O horário deste treino já terminou.');
  conferirLocal(a, pos, 'iniciar o treino');
  if (a.bloqueado_ate && ms(a.bloqueado_ate) > agora()) return { ok: false, restantes: 0, bloqueado_ate: a.bloqueado_ate };
  if (codigo.replace(/\D/g, '') !== a.codigo) {
    const t = a.tentativas + 1;
    if (t >= 5) { a.tentativas = 0; a.bloqueado_ate = iso(agora() + 10 * MIN); return { ok: false, restantes: 0, bloqueado_ate: a.bloqueado_ate }; }
    a.tentativas = t; a.bloqueado_ate = null;
    return { ok: false, restantes: 5 - t };
  }
  a.tentativas = 0; a.bloqueado_ate = null;
  a.status = 'em_andamento'; a.iniciado_em = iso(agora()); a.checkin_personal_em ??= iso(agora());
  return { ok: true, iniciado_em: a.iniciado_em };
}

export function finalizarTreino(db: DemoDB, uid: string, agId: string) {
  const a = treino(db, agId);
  if (!ePersonalDo(db, a, uid)) falha('Quem finaliza o treino é o personal.');
  if (a.status !== 'em_andamento') falha('O treino não está em andamento.');
  a.status = 'concluido';
  a.finalizado_em = iso(agora());
  return { status: 'concluido' as const, liberar_em: agendarLiberacao(db, a) };
}

export function registrarAusencia(db: DemoDB, uid: string, agId: string, pos: LatLng | null) {
  const a = treino(db, agId);
  const souPersonal = ePersonalDo(db, a, uid);
  if (!souPersonal && !participantePago(db, a, uid)) falha('Sem permissão.');
  if (a.status !== 'confirmado') falha('A ausência só pode ser registrada antes de o treino começar.');
  if (agora() < ms(a.inicio) + 15 * MIN) falha('Aguarde os 15 minutos de tolerância depois do horário marcado.');
  if (agora() > ms(a.fim) + 2 * HORA) falha('O prazo para registrar a ausência terminou.');
  conferirLocal(a, pos, 'registrar a ausência');
  const hm = (s: string) => new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (souPersonal) {
    if (a.checkin_aluno_em) falha(`O aluno registrou chegada às ${hm(a.checkin_aluno_em)}. Peça o código de início a ele.`);
    a.status = 'nao_compareceu'; a.finalizado_em = iso(agora()); a.checkin_personal_em ??= iso(agora());
    return { status: 'nao_compareceu' as const, liberar_em: agendarLiberacao(db, a), reembolso: 0, credito: 0 };
  }
  if (a.checkin_personal_em) falha(`O personal registrou chegada às ${hm(a.checkin_personal_em)}. Fale com ele pelo chat.`);
  a.checkin_aluno_em ??= iso(agora());
  creditarPagadores(db, a.id, 'personal_ausente');
  const total = encerrarComReembolso(db, a, 'cancelado_personal', 'personal_ausente');
  registrarOcorrencia(db, a.personal_id, a.id, 'ausencia');
  return { status: 'cancelado_personal' as const, liberar_em: null, reembolso: total, credito: 10 };
}

// ───────────────────────── depois do treino ─────────────────────────
export function avaliarTreino(db: DemoDB, uid: string, agId: string, nota: number, comentario?: string | null) {
  const a = treino(db, agId);
  if (a.status !== 'concluido') falha('Só é possível avaliar treinos concluídos.');
  if (ePersonalDo(db, a, uid)) falha('O personal não avalia o próprio treino.');
  if (!(a.aluno_id === uid || cotasDe(db, a.id).some((c) => c.participante_id === uid && c.pago_em))) falha('Só quem participou pode avaliar.');
  if (!nota || nota < 1 || nota > 5) falha('Dê uma nota de 1 a 5.');
  if (db.avaliacoes.some((v) => v.agendamento_id === a.id && v.aluno_id === uid)) falha('Você já avaliou este treino.');
  db.avaliacoes.unshift({
    id: novoId(), aluno_id: uid, aluno_nome: db.perfis[uid]?.nome ?? 'Aluno', personal_id: a.personal_id, agendamento_id: a.id, nota,
    comentario: (comentario ?? '').trim().slice(0, 500), created_at: iso(agora()),
  });
  const p = personal(db, a.personal_id);
  p.rating = Math.round(((p.rating * p.total_avaliacoes + nota) / (p.total_avaliacoes + 1)) * 10) / 10;
  p.total_avaliacoes += 1;
}

export function confirmarTreino(db: DemoDB, uid: string, agId: string, nota?: number | null, comentario?: string | null) {
  const a = treino(db, agId);
  if (ePersonalDo(db, a, uid)) falha('Quem confirma é o aluno.');
  if (a.status !== 'concluido' && a.status !== 'nao_compareceu') falha('Você poderá confirmar depois que o personal finalizar o treino.');
  let n = 0;
  for (const c of cotasDe(db, a.id).filter((x) => x.pagador_id === uid && x.status === 'paga' && !x.liberada_em && !x.contestada_em)) {
    c.confirmada_em = iso(agora());
    liberarCota(db, c);
    n++;
  }
  if (nota != null && a.status === 'concluido' && !db.avaliacoes.some((v) => v.agendamento_id === a.id && v.aluno_id === uid)) avaliarTreino(db, uid, a.id, nota, comentario);
  if (n === 0 && nota == null) falha('Não há pagamento seu aguardando confirmação.');
  return { liberadas: n };
}

export function contestarTreino(db: DemoDB, uid: string, agId: string, motivo: MotivoContestacao, descricao?: string | null): ResultadoContestacao {
  const a = treino(db, agId);
  if (a.status !== 'concluido' && a.status !== 'nao_compareceu') falha('A contestação é aberta depois que o treino termina.');
  if (!['nao_aconteceu', 'incompleto', 'conduta', 'cobranca', 'outro'].includes(motivo)) falha('Escolha um motivo.');
  if (!cotasDe(db, a.id).some((c) => c.pagador_id === uid && c.status === 'paga' && !c.liberada_em)) {
    falha('O prazo para contestar terminou ou o pagamento já foi liberado. Fale com o suporte.');
  }
  // A recusa automática de "não aconteceu" não impede contestar por outro motivo.
  if (db.contests.some((c) => c.agendamento_id === a.id && c.autor_id === uid && c.status !== 'rejeitada_auto')) falha('Você já abriu uma contestação para este treino.');
  if (motivo === 'nao_aconteceu' && db.contests.some((c) => c.agendamento_id === a.id && c.autor_id === uid && c.status === 'rejeitada_auto')) {
    falha('O código de início confirma que o treino aconteceu. Escolha outro motivo ou fale com o suporte.');
  }
  const desc = descricao ? descricao.slice(0, 1000) : null;
  const min = a.iniciado_em ? Math.floor(((ms(a.finalizado_em) || agora()) - ms(a.iniciado_em)) / MIN) : 0;
  if (motivo === 'nao_aconteceu' && a.iniciado_em && min >= 45) {
    const resposta = `O código de início foi digitado no local e o treino durou ${min} minutos.`;
    const id = novoId();
    db.contests.push({ id, agendamento_id: a.id, autor_id: uid, motivo, descricao: desc, status: 'rejeitada_auto', congela: false, resposta, criado_em: iso(agora()), resolvido_em: iso(agora()) });
    return { id, status: 'rejeitada_auto', congela: false, mensagem: `${resposta} Se algo deu errado, escolha outro motivo ou fale com o suporte.` };
  }
  const abusos = db.contests.filter((c) => c.autor_id === uid && (c.status === 'improcedente' || c.status === 'rejeitada_auto') && ms(c.criado_em) > agora() - 90 * DIA).length;
  const congela = abusos < 3;
  const id = novoId();
  db.contests.push({ id, agendamento_id: a.id, autor_id: uid, motivo, descricao: desc, status: 'aberta', congela, resposta: null, criado_em: iso(agora()), resolvido_em: null });
  if (congela) cotasDe(db, a.id).filter((c) => c.pagador_id === uid && c.status === 'paga' && !c.liberada_em).forEach((c) => { c.contestada_em = iso(agora()); });
  return { id, status: 'aberta', congela };
}

// ───────────────────────── cancelamento ─────────────────────────
const pctAluno = (inicio: string) => {
  const falta = ms(inicio) - agora();
  return falta >= 2 * HORA ? 1 : falta >= 30 * MIN ? 0.5 : 0;
};

export function cancelarAgendamento(db: DemoDB, uid: string, agId: string, motivo?: string | null) {
  const a = treino(db, agId);
  if (!['pendente_pagamento', 'aguardando_grupo', 'confirmado'].includes(a.status)) falha('Este treino não pode mais ser cancelado.');
  if (ePersonalDo(db, a, uid)) {
    const pagou = cotasDe(db, a.id).some((c) => c.status === 'paga');
    if (pagou && ms(a.inicio) - agora() < 24 * HORA) {
      creditarPagadores(db, a.id, 'cancelamento_personal');
      registrarOcorrencia(db, a.personal_id, a.id, 'cancelamento_tardio');
    }
    return { status: 'cancelado_personal' as AgendamentoStatus, reembolso: encerrarComReembolso(db, a, 'cancelado_personal', 'cancelado_pelo_personal'), pct: 1 };
  }
  if (a.aluno_id === uid && (a.status === 'pendente_pagamento' || a.status === 'aguardando_grupo' || a.modo_pagamento === 'organizador' || a.local_tipo === 'domicilio')) {
    const pct = a.status === 'confirmado' ? pctAluno(a.inicio) : 1;
    let meu = 0;
    for (const c of cotasDe(db, a.id).filter((x) => ['aberta', 'reservada', 'paga'].includes(x.status))) {
      if (c.pagador_id === uid) meu += reembolsarCota(db, c, pct, 'cancelado_pelo_aluno');
      else reembolsarCota(db, c, 1, 'cancelado_pelo_organizador');
      liberarCota(db, c);
    }
    db.pags.filter((g) => g.agendamento_id === a.id && g.status === 'pendente').forEach((g) => { g.status = 'cancelado'; });
    a.status = 'cancelado_aluno';
    a.cancelado_em = iso(agora());
    a.motivo_cancelamento = (motivo ?? '').trim().slice(0, 120) || 'cancelado_pelo_aluno';
    return { status: a.status, reembolso: cent(meu), pct };
  }
  if (!cotasDe(db, a.id).some((c) => c.pagador_id === uid && (c.status === 'reservada' || c.status === 'paga'))) falha('Você não tem participação ativa neste treino.');
  const pct = a.status === 'confirmado' ? pctAluno(a.inicio) : 1;
  let meu = 0;
  for (const c of cotasDe(db, a.id).filter((x) => x.pagador_id === uid && (x.status === 'reservada' || x.status === 'paga'))) {
    if (c.status === 'reservada') { c.status = 'aberta'; c.participante_id = null; c.pagador_id = null; c.pagamento_id = null; c.reservada_ate = null; continue; }
    meu += reembolsarCota(db, c, pct, 'cancelado_pelo_aluno');
    liberarCota(db, c);
    if (a.status === 'aguardando_grupo' && c.tipo === 'vaga') {
      db.cotas.push({ ...c, id: novoId(), participante_id: null, pagador_id: null, pagamento_id: null, status: 'aberta', reservada_ate: null, pago_em: null, cancelada_em: null, reembolso: 0, retido: null, liberar_em: null, liberada_em: null, confirmada_em: null, contestada_em: null, criado_em: iso(agora()) });
    }
  }
  db.pags.filter((g) => g.agendamento_id === a.id && g.pagador_id === uid && g.status === 'pendente').forEach((g) => { g.status = 'cancelado'; });
  if (a.status === 'confirmado' && !cotasDe(db, a.id).some((c) => c.status === 'paga')) {
    a.status = 'cancelado_aluno'; a.motivo_cancelamento = 'todos_cancelaram'; a.cancelado_em = iso(agora());
  }
  return { status: a.status, reembolso: cent(meu), pct };
}

// ───────────────────────── leitura ─────────────────────────
export function papelEm(db: DemoDB, a: AgDemo, uid: string): 'personal' | 'organizador' | 'convidado' | null {
  if (ePersonalDo(db, a, uid)) return 'personal';
  if (a.aluno_id === uid) return 'organizador';
  return cotasDe(db, a.id).some((c) => c.participante_id === uid && c.status !== 'aberta') ? 'convidado' : null;
}

export function projetar(db: DemoDB, a: AgDemo, uid: string): Agendamento | null {
  const papel = papelEm(db, a, uid);
  if (!papel) return null;
  const p = personal(db, a.personal_id);
  const cs = cotasDe(db, a.id);
  const liberadoEnd = a.local_tipo !== 'domicilio' || papel === 'organizador'
    || (papel === 'personal' && DEPOIS_DO_PAGAMENTO.includes(a.status))
    || (papel === 'convidado' && CHAT.includes(a.status) && cs.some((c) => c.participante_id === uid && c.status === 'paga'));
  const minhas = cs.filter((c) => c.pagador_id === uid);
  const pagasVisiveis = cs.filter((c) => c.status === 'paga' && (papel === 'personal' || c.pagador_id === uid));
  const parte = cs.filter((c) => c.tipo === 'vaga' && (c.participante_id === uid || c.pagador_id === uid))
    .sort((x, y) => Number(y.participante_id === uid) - Number(x.participante_id === uid) || ms(y.criado_em) - ms(x.criado_em))[0];
  const liberarPend = pagasVisiveis.filter((c) => !c.liberada_em && c.liberar_em).map((c) => ms(c.liberar_em));
  const contest = db.contests.filter((c) => c.agendamento_id === a.id && (papel === 'personal' || c.autor_id === uid))
    .sort((x, y) => Number(y.status === 'aberta') - Number(x.status === 'aberta') || ms(y.criado_em) - ms(x.criado_em))[0];
  return {
    id: a.id, aluno_id: a.aluno_id, personal_id: a.personal_id, personal_profile_id: p.profile_id,
    aluno_nome: db.perfis[a.aluno_id]?.nome ?? 'Aluno', personal_nome: p.nome, personal_avatar: p.avatar_url,
    inicio: a.inicio, fim: a.fim, valor: a.valor, participantes: a.participantes, status: a.status, local_tipo: a.local_tipo,
    local_nome: liberadoEnd ? a.priv.local_nome ?? a.local_nome : a.local_nome,
    ponto_latitude: liberadoEnd ? a.priv.latitude : a.ponto_latitude, ponto_longitude: liberadoEnd ? a.priv.longitude : a.ponto_longitude,
    endereco_liberado: liberadoEnd, checkin_aluno_em: a.checkin_aluno_em, checkin_personal_em: a.checkin_personal_em,
    iniciado_em: a.iniciado_em, finalizado_em: a.finalizado_em, expira_em: a.expira_em, modo_pagamento: a.modo_pagamento,
    grupo_ate: a.grupo_ate, convite_token: papel === 'organizador' ? a.convite_token : null, papel,
    vagas_pagas: a.modo_pagamento === 'organizador' ? (cs.some((c) => c.status === 'paga') ? a.participantes : 0) : cs.filter((c) => c.tipo === 'vaga' && c.status === 'paga').length,
    valor_por_pessoa: cent(a.valor / a.participantes),
    meu_valor: soma(minhas.filter((c) => c.pago_em || c.status === 'reservada').map((c) => c.valor)),
    meu_reembolso: soma(minhas.map((c) => c.reembolso)),
    minha_parte: parte?.status ?? null,
    repasse: cent(soma(cs.map((c) => (c.status === 'paga' ? c.valor : c.pago_em ? c.retido ?? 0 : 0))) * 0.85),
    liberar_em: liberarPend.length ? iso(Math.min(...liberarPend)) : null,
    liberado: pagasVisiveis.length > 0 && pagasVisiveis.every((c) => !!c.liberada_em),
    confirmado: minhas.some((c) => !!c.confirmada_em),
    contestacao: contest?.status ?? null,
    avaliado: db.avaliacoes.some((v) => v.agendamento_id === a.id && v.aluno_id === uid),
    motivo_cancelamento: a.motivo_cancelamento,
    nomes: cs.filter((c) => c.tipo === 'vaga' && c.status === 'paga').sort((x, y) => (x.numero ?? 0) - (y.numero ?? 0)).map((c) => primeiroNome(c.participante_id ? db.perfis[c.participante_id]?.nome : null)),
  };
}

export function meusAgendamentos(db: DemoDB, uid: string): Agendamento[] {
  return db.ags.map((a) => projetar(db, a, uid)).filter((x): x is Agendamento => !!x).sort((x, y) => x.inicio.localeCompare(y.inicio));
}

export function detalheAgendamento(db: DemoDB, uid: string, agId: string): DetalheAgendamento {
  const a = treino(db, agId);
  const papel = papelEm(db, a, uid) ?? falha('Sem permissão.');
  const cs = cotasDe(db, a.id);
  const pagasVis = cs.filter((c) => c.status === 'paga' && (papel === 'personal' || c.pagador_id === uid));
  const contest = db.contests.filter((c) => c.agendamento_id === a.id && c.autor_id === uid)
    .sort((x, y) => Number(x.status === 'rejeitada_auto') - Number(y.status === 'rejeitada_auto') || ms(y.criado_em) - ms(x.criado_em))[0];
  const parqDe = (id: string) => db.parq[id];
  return {
    papel,
    vagas: cs.filter((c) => c.tipo === 'vaga' && ['aberta', 'reservada', 'paga'].includes(c.status)).sort((x, y) => (x.numero ?? 0) - (y.numero ?? 0)).map((c) => ({
      numero: c.numero ?? 0, status: c.status, valor: c.valor,
      nome: c.participante_id ? primeiroNome(db.perfis[c.participante_id]?.nome) : c.status === 'aberta' ? null : 'Convidado',
      sou_eu: c.participante_id === uid, organizador: c.participante_id === a.aluno_id, reservada_ate: c.reservada_ate,
    })),
    valor_cobrir: papel === 'organizador' && a.status === 'aguardando_grupo' ? soma(cs.filter((c) => c.tipo === 'vaga' && c.status === 'aberta').map((c) => c.valor)) : null,
    valor_reduzir: papel === 'organizador' && a.status === 'aguardando_grupo' ? valorReducao(db, a) : null,
    pagando_agora: cs.filter((c) => c.tipo === 'vaga' && c.status === 'reservada' && c.participante_id && c.participante_id !== a.aluno_id).length,
    meus_pagamentos: db.pags.filter((g) => g.agendamento_id === a.id && g.pagador_id === uid && (g.status === 'pendente' || g.status === 'pago'))
      .sort((x, y) => ms(x.criado_em) - ms(y.criado_em))
      .map((g) => ({ id: g.id, finalidade: g.finalidade, valor: g.valor, valor_credito: g.valor_credito, valor_pix: cent(g.valor - g.valor_credito), status: g.status as 'pendente' | 'pago', pago_em: g.pago_em, expira_em: g.expira_em })),
    meus_reembolsos: db.reembs.filter((r) => r.agendamento_id === a.id && r.beneficiario_id === uid).sort((x, y) => ms(x.criado_em) - ms(y.criado_em))
      .map((r) => ({ id: r.id, valor: r.valor, valor_credito: r.valor_credito, status: r.status, motivo: r.motivo, criado_em: r.criado_em, concluido_em: r.concluido_em })),
    credito: papel !== 'personal' ? saldoCreditos(db, uid) : 0,
    minha_contestacao: contest ? { motivo: contest.motivo, status: contest.status, criado_em: contest.criado_em, resposta: contest.resposta, congela: contest.congela } : null,
    contestacoes_abertas: papel === 'personal' ? db.contests.filter((c) => c.agendamento_id === a.id && c.status === 'aberta').length : 0,
    liberacao: {
      liberar_em: pagasVis.some((c) => !c.liberada_em && c.liberar_em) ? iso(Math.min(...pagasVis.filter((c) => !c.liberada_em && c.liberar_em).map((c) => ms(c.liberar_em)))) : null,
      liberado: pagasVis.length > 0 && pagasVis.every((c) => !!c.liberada_em), confirmado: pagasVis.some((c) => !!c.confirmada_em),
      congelado: pagasVis.some((c) => !!c.contestada_em && !c.liberada_em), valor: soma(pagasVis.map((c) => c.valor)),
    },
    codigo: papel === 'personal' ? { bloqueado_ate: a.bloqueado_ate && ms(a.bloqueado_ate) > agora() ? a.bloqueado_ate : null, restantes: 5 - a.tentativas } : null,
    parq: papel === 'personal' && CHAT.includes(a.status)
      ? [...new Set(cs.filter((c) => c.participante_id && c.status === 'paga').map((c) => c.participante_id as string))].map((id) => {
        const q = parqDe(id);
        return {
          nome: primeiroNome(db.perfis[id]?.nome), respondido: !!q, alguma_sim: !!q && q.respostas.some(Boolean),
          liberacao_medica: !!q?.liberacao_medica, observacoes: q?.observacoes ?? null, valido_ate: q?.valido_ate ?? null,
        };
      })
      : null,
    pct_cancelamento: papel !== 'personal' ? pctAluno(a.inicio) : null,
  };
}

export function horariosOcupados(db: DemoDB, personalId: string, de: number, ate: number) {
  return db.ags.filter((a) => a.personal_id === personalId && ms(a.fim) > de && ms(a.inicio) < ate && OCUPA.includes(a.status)
    && (a.status !== 'pendente_pagamento' || ms(a.expira_em) > agora())).map((a) => ({ inicio: a.inicio, fim: a.fim }));
}

// ───────────────────────── carteira, créditos, PAR-Q ─────────────────────────
const mascararCpf = (p: string) => `***.${p.slice(3, 6)}.${p.slice(6, 9)}-**`;
const mascararChave = (tipo: ChavePixTipo, p: string) =>
  tipo === 'cpf' ? mascararCpf(p) : tipo === 'email' ? `${p.split('@')[0].slice(0, 2)}***@${p.split('@')[1] ?? ''}` : tipo === 'telefone' ? `(**) *****-${p.slice(-4)}` : `${p.slice(0, 4)}…${p.slice(-4)}`;

function personalDoUsuario(db: DemoDB, uid: string) {
  return db.personals.find((p) => p.profile_id === uid) ?? null;
}

export function minhaCarteira(db: DemoDB, uid: string): Carteira {
  const p = personalDoUsuario(db, uid) ?? falha('A carteira é do personal.');
  const dele = new Set(db.ags.filter((a) => a.personal_id === p.id).map((a) => a.id));
  const pagas = db.cotas.filter((c) => dele.has(c.agendamento_id) && c.status === 'paga');
  const d = new Date(agora());
  const iniMes = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const lancs = db.lancs.filter((l) => l.personal_id === p.id);
  const concluidos = db.ags.filter((a) => a.personal_id === p.id && a.status === 'concluido');
  const pendentes = pagas.filter((c) => !c.liberada_em);
  const porTreino = new Map<string, CotaDemo[]>();
  for (const c of pendentes) porTreino.set(c.agendamento_id, [...(porTreino.get(c.agendamento_id) ?? []), c]);
  const rec = db.recebimento[p.id];
  const proximas = pendentes.filter((c) => !c.contestada_em && c.liberar_em).map((c) => ms(c.liberar_em));
  return {
    disponivel: soma(lancs.map((l) => l.valor)),
    em_garantia: cent(soma(pendentes.filter((c) => !c.liberar_em).map((c) => c.valor)) * 0.85),
    a_liberar: cent(soma(pendentes.filter((c) => c.liberar_em && !c.contestada_em).map((c) => c.valor)) * 0.85),
    em_analise: cent(soma(pendentes.filter((c) => c.contestada_em).map((c) => c.valor)) * 0.85),
    proxima_liberacao: proximas.length ? iso(Math.min(...proximas)) : null,
    recebido_mes: soma(lancs.filter((l) => ['treino', 'cancelamento', 'ausencia_aluno', 'ajuste'].includes(l.tipo) && ms(l.criado_em) >= iniMes).map((l) => l.valor)),
    treinos_mes: concluidos.filter((a) => ms(a.inicio) >= iniMes).length,
    liberacao_horas: treinosConcluidos(db, p.id) < 5 ? 48 : 24,
    a_receber: [...porTreino.entries()].map(([agId, cs]) => {
      const a = treino(db, agId);
      const libs = cs.filter((c) => c.liberar_em).map((c) => ms(c.liberar_em));
      return {
        agendamento_id: agId, inicio: a.inicio, status: a.status, aluno_nome: db.perfis[a.aluno_id]?.nome ?? 'Aluno', valor: cent(soma(cs.map((c) => c.valor)) * 0.85),
        liberar_em: libs.length ? iso(Math.min(...libs)) : null, em_analise: cs.some((c) => !!c.contestada_em),
      };
    }).sort((x, y) => (ms(x.liberar_em) || Infinity) - (ms(y.liberar_em) || Infinity) || x.inicio.localeCompare(y.inicio)).slice(0, 30),
    lancamentos: lancs.sort((x, y) => ms(y.criado_em) - ms(x.criado_em)).slice(0, 60)
      .map((l) => ({ id: l.id, tipo: l.tipo, valor: l.valor, bruto: l.bruto, taxa: l.taxa, agendamento_id: l.agendamento_id, descricao: l.descricao, criado_em: l.criado_em })),
    saques: db.saques.filter((s) => s.personal_id === p.id).sort((x, y) => ms(y.solicitado_em) - ms(x.solicitado_em)).slice(0, 20)
      .map((s) => ({ id: s.id, valor: s.valor, status: s.status, chave_pix_mascarada: s.chave_pix_mascarada, solicitado_em: s.solicitado_em, processado_em: s.processado_em })),
    recebimento: rec ? { titular: rec.titular, cpf: mascararCpf(rec.cpf), chave_tipo: rec.chave_tipo, chave: mascararChave(rec.chave_tipo, rec.chave) } : null,
  };
}

export function salvarDadosRecebimento(db: DemoDB, uid: string, titular: string, cpf: string, tipo: ChavePixTipo, chave: string) {
  const p = personalDoUsuario(db, uid) ?? falha('Apenas personais cadastram dados de recebimento.');
  const nome = titular.trim();
  const doc = cpf.replace(/\D/g, '');
  if (nome.length < 5 || !nome.includes(' ')) falha('Informe o nome completo do titular.');
  if (!validarCPF(doc)) falha('CPF inválido.');
  const e = validarChavePix(tipo, chave, doc);
  if (e) falha(e);
  let k = chave.trim();
  if (tipo === 'cpf') k = k.replace(/\D/g, '');
  if (tipo === 'email' || tipo === 'aleatoria') k = k.toLowerCase();
  if (tipo === 'telefone') { k = k.replace(/\D/g, ''); if (/^55\d{10,11}$/.test(k)) k = k.slice(2); k = `+55${k}`; }
  db.recebimento[p.id] = { titular: nome, cpf: doc, chave_tipo: tipo, chave: k };
  return { titular: nome, cpf: mascararCpf(doc), chave_tipo: tipo, chave: mascararChave(tipo, k) };
}

export function solicitarSaque(db: DemoDB, uid: string, valor: number) {
  const p = personalDoUsuario(db, uid) ?? falha('Apenas personais fazem saques.');
  const rec = db.recebimento[p.id] ?? falha('Cadastre seus dados de recebimento antes do primeiro saque.');
  const v = cent(valor);
  if (!v || v < 20) falha('O saque mínimo é de R$ 20,00.');
  const saldo = soma(db.lancs.filter((l) => l.personal_id === p.id).map((l) => l.valor));
  if (v > saldo) falha('Saldo disponível insuficiente.');
  const id = novoId();
  db.saques.push({ id, personal_id: p.id, valor: v, status: 'solicitado', chave_pix_mascarada: mascararChave(rec.chave_tipo, rec.chave), solicitado_em: iso(agora()), processado_em: null });
  db.lancs.push({ id: novoId(), personal_id: p.id, tipo: 'saque', valor: -v, bruto: null, taxa: null, agendamento_id: null, cota_id: null, saque_id: id, descricao: 'Saque via Pix', criado_em: iso(agora()) });
  return { id, valor: v, status: 'solicitado' as const, saldo: cent(saldo - v) };
}

export function meusCreditos(db: DemoDB, uid: string): Creditos {
  return {
    saldo: saldoCreditos(db, uid),
    itens: db.creditos.filter((c) => c.aluno_id === uid).sort((x, y) => ms(y.criado_em) - ms(x.criado_em))
      .map((c) => ({ valor: c.valor, saldo: c.saldo, motivo: c.motivo, expira_em: c.expira_em, criado_em: c.criado_em })),
  };
}

export function meuParq(db: DemoDB, uid: string): Parq {
  const q = db.parq[uid];
  if (!q) return { respondido: false, valido: false };
  const sim = q.respostas.some(Boolean);
  return {
    respondido: true, respostas: q.respostas, alguma_sim: sim, liberacao_medica: q.liberacao_medica, observacoes: q.observacoes,
    valido_ate: q.valido_ate, valido: ms(q.valido_ate) > agora() && (!sim || q.liberacao_medica), atualizado_em: q.atualizado_em,
  };
}

export function salvarParq(db: DemoDB, uid: string, respostas: boolean[], observacoes: string, liberacao: boolean, consentimento: boolean): Parq {
  if (db.perfis[uid]?.role !== 'aluno') falha('O questionário é do aluno.');
  if (respostas.length !== 7 || respostas.some((r) => typeof r !== 'boolean')) falha('Responda as 7 perguntas.');
  if (!consentimento) falha('Autorize o uso das respostas para continuar.');
  const sim = respostas.some(Boolean);
  db.parq[uid] = {
    respostas: [...respostas], liberacao_medica: sim && liberacao, observacoes: observacoes.trim().slice(0, 500) || null,
    consentido_em: iso(agora()), valido_ate: iso(agora() + 365 * DIA), atualizado_em: iso(agora()),
  };
  return meuParq(db, uid);
}

// ───────────────────────── bloqueio e denúncia ─────────────────────────
export function bloquear(db: DemoDB, uid: string, alvo: string) {
  if (!alvo || alvo === uid) falha('Usuário inválido.');
  if (!db.perfis[alvo]) falha('Usuário não encontrado.');
  if (!db.bloqueios.some((b) => b.autor_id === uid && b.bloqueado_id === alvo)) db.bloqueios.push({ autor_id: uid, bloqueado_id: alvo, criado_em: iso(agora()) });
}
export function desbloquear(db: DemoDB, uid: string, alvo: string) {
  db.bloqueios = db.bloqueios.filter((b) => !(b.autor_id === uid && b.bloqueado_id === alvo));
}
export function meusBloqueios(db: DemoDB, uid: string): Bloqueado[] {
  return db.bloqueios.filter((b) => b.autor_id === uid).sort((x, y) => ms(y.criado_em) - ms(x.criado_em))
    .map((b) => ({ usuario_id: b.bloqueado_id, nome: db.perfis[b.bloqueado_id]?.nome ?? 'Usuário', avatar_url: db.perfis[b.bloqueado_id]?.avatar_url ?? '', criado_em: b.criado_em }));
}

export function denunciar(db: DemoDB, uid: string, o: { agendamentoId?: string | null; motivo: string; descricao?: string | null; bloquear?: boolean; denunciadoId?: string | null }) {
  if (!o.motivo.trim()) falha('Escolha um motivo.');
  let alvo: string;
  if (o.agendamentoId) {
    const a = treino(db, o.agendamentoId);
    if (!ehParticipante(db, a, uid)) falha('Sem permissão.');
    const pprof = personal(db, a.personal_id).profile_id;
    alvo = pprof === uid ? o.denunciadoId ?? a.aluno_id : pprof;
    if (pprof === uid && o.denunciadoId && o.denunciadoId !== a.aluno_id && !cotasDe(db, a.id).some((c) => c.participante_id === o.denunciadoId)) {
      falha('Esta pessoa não participa do treino.');
    }
  } else {
    alvo = o.denunciadoId ?? '';
    if (!db.personals.some((p) => p.profile_id === alvo)) falha('Perfil não encontrado.');
  }
  if (alvo === uid) falha('Você não pode denunciar a si mesmo.');
  db.denuncias.push({ id: novoId(), agendamento_id: o.agendamentoId ?? null, autor_id: uid, denunciado_id: alvo, motivo: o.motivo.trim().slice(0, 80), descricao: o.descricao?.trim().slice(0, 1000) || null });
  if (o.bloquear) bloquear(db, uid, alvo);
}

// ───────────────────────── rotina (no servidor, a cada minuto) ─────────────────────────
export function rotina(db: DemoDB) {
  expirarReservasVencidas(db);
  const vencidas = new Set(db.cotas.filter((c) => c.status === 'reservada' && ms(c.reservada_ate) <= agora()).map((c) => c.agendamento_id));
  for (const agId of vencidas) {
    const a = db.ags.find((x) => x.id === agId);
    if (a?.status !== 'aguardando_grupo') continue;
    for (const c of cotasDe(db, agId).filter((x) => x.status === 'reservada' && ms(x.reservada_ate) <= agora())) {
      if (c.tipo === 'vaga') { c.status = 'aberta'; c.participante_id = null; c.pagador_id = null; c.pagamento_id = null; c.reservada_ate = null; }
      else { c.status = 'cancelada'; c.cancelada_em = iso(agora()); c.reservada_ate = null; }
    }
  }
  db.pags.filter((g) => g.status === 'pendente' && ms(g.expira_em) <= agora()).forEach((g) => { g.status = 'expirado'; });
  for (const a of db.ags.filter((x) => x.status === 'aguardando_grupo' && ms(x.grupo_ate) <= agora())) {
    const fechando = db.pags.some((g) => g.agendamento_id === a.id && g.status === 'pendente' && (g.finalidade === 'cobrir' || g.finalidade === 'reduzir') && ms(g.expira_em) > agora());
    if (!fechando) encerrarComReembolso(db, a, 'expirado', 'grupo_incompleto');
  }
  for (const a of db.ags.filter((x) => x.status === 'em_andamento' && ms(x.fim) + 30 * MIN <= agora())) {
    a.status = 'concluido'; a.finalizado_em = iso(agora()); agendarLiberacao(db, a);
  }
  for (const a of db.ags.filter((x) => x.status === 'confirmado' && ms(x.fim) + 2 * HORA <= agora())) {
    if (a.checkin_personal_em && a.checkin_aluno_em) { a.status = 'concluido'; a.finalizado_em = iso(agora()); agendarLiberacao(db, a); }
    else if (a.checkin_personal_em) { a.status = 'nao_compareceu'; a.finalizado_em = iso(agora()); agendarLiberacao(db, a); }
    else encerrarComReembolso(db, a, 'nao_realizado', 'nao_iniciado');
  }
  for (const c of db.cotas.filter((x) => x.status === 'paga' && !x.liberada_em && x.liberar_em && ms(x.liberar_em) <= agora() && !x.contestada_em)) liberarCota(db, c);
  // estorno do Pix: na prévia o "gateway" responde em alguns segundos
  for (const r of db.reembs.filter((x) => x.status === 'pendente' || x.status === 'processando')) {
    const idade = agora() - ms(r.criado_em);
    if (idade > 9_000) { r.status = 'concluido'; r.concluido_em = iso(agora()); } else if (idade > 3_000) r.status = 'processando';
  }
}

// ───────────────────────── dados iniciais da prévia ─────────────────────────
export const ALUNO_DEMO = 'demo-aluno';
export const PERSONAL_DEMO = 'u-p1';
/** Código do treino de hoje da Ana com o Rafael (prévia do personal). */
export const CODIGO_DEMO = '2468';

export function criarSeed(base = agora()): DemoDB {
  const hora = (d: number, h: number, m = 0) => { const x = new Date(base); return new Date(x.getFullYear(), x.getMonth(), x.getDate() + d, h, m, 0, 0).getTime(); };
  const arred = (t: number, passo = 5 * MIN) => Math.round(t / passo) * passo;
  const perfis: Record<string, PerfilDemo> = {
    [ALUNO_DEMO]: { id: ALUNO_DEMO, nome: 'Lucas Almeida', avatar_url: 'https://i.pravatar.cc/300?img=33', role: 'aluno', telefoneVerificado: true },
    x0: { id: 'x0', nome: 'Ana Beatriz Souza', avatar_url: '', role: 'aluno', telefoneVerificado: true },
    x1: { id: 'x1', nome: 'Pedro Henrique Lima', avatar_url: '', role: 'aluno', telefoneVerificado: true },
    x2: { id: 'x2', nome: 'Marcos Vieira', avatar_url: '', role: 'aluno', telefoneVerificado: true },
    x3: { id: 'x3', nome: 'Júlia Ramos', avatar_url: '', role: 'aluno', telefoneVerificado: true },
    marina: { id: 'marina', nome: 'Marina Costa', avatar_url: 'https://i.pravatar.cc/300?img=45', role: 'aluno', telefoneVerificado: true },
    tiago: { id: 'tiago', nome: 'Tiago Nunes', avatar_url: 'https://i.pravatar.cc/300?img=53', role: 'aluno', telefoneVerificado: true },
  };
  const personals = MOCK_PERSONALS.map((p) => ({ ...p, cref_validado: true }));
  for (const p of personals) perfis[p.profile_id] = { id: p.profile_id, nome: p.nome, avatar_url: p.avatar_url, role: 'personal', telefoneVerificado: true };
  const [p1, p2, p3, p4] = personals;

  const db: DemoDB = {
    perfis, personals, ags: [], cotas: [], pags: [], reembs: [], creditos: [], lancs: [], saques: [], contests: [], parq: {}, avaliacoes: [],
    bloqueios: [], denuncias: [], recebimento: {}, ocorrencias: [], mensagens: {}, sosEventos: [], compartilhamentos: [], favoritos: ['p2'],
  };

  const parqOk = (uid: string, mesesAtras = 2, extra: Partial<ParqDemo> = {}) => {
    const em = base - mesesAtras * 30 * DIA;
    db.parq[uid] = { respostas: [false, false, false, false, false, false, false], liberacao_medica: false, observacoes: null, consentido_em: iso(em), valido_ate: iso(em + 365 * DIA), atualizado_em: iso(em), ...extra };
  };
  [ALUNO_DEMO, 'x0', 'x1', 'x2', 'x3', 'tiago'].forEach((u) => parqOk(u));
  parqOk('marina', 1, { respostas: [false, false, false, false, true, false, false], liberacao_medica: true, observacoes: 'Asma controlada; levo a bombinha.' });

  /** Cria um treino já pago por quem participa. */
  const treinoPago = (o: {
    id: string; p: PersonalResumo; aluno: string; inicio: number; status: AgendamentoStatus; local_tipo?: LocalTipo; local?: string;
    pessoas?: [string, number][]; modo?: ModoPagamento; codigo?: string; extra?: Partial<AgDemo>; pagoEm?: number;
  }) => {
    const pessoas = o.pessoas ?? [[o.aluno, o.p.preco_hora]];
    const valor = cent(o.p.preco_hora + o.p.preco_pessoa_extra * (pessoas.length - 1));
    const lat = o.p.latitude, lng = o.p.longitude;
    const a: AgDemo = {
      id: o.id, aluno_id: o.aluno, personal_id: o.p.id, inicio: iso(o.inicio), fim: iso(o.inicio + HORA), valor, preco_base: o.p.preco_hora, preco_extra: o.p.preco_pessoa_extra,
      participantes: pessoas.length, status: o.status, local_tipo: o.local_tipo ?? 'academia', local_nome: o.local ?? o.p.sinal_verde_local ?? `Academia — ${o.p.bairro}`,
      ponto_latitude: lat, ponto_longitude: lng, priv: { local_nome: o.local ?? o.p.sinal_verde_local ?? `Academia — ${o.p.bairro}`, latitude: lat, longitude: lng },
      codigo: o.codigo ?? novoCodigo(), tentativas: 0, bloqueado_ate: null, checkin_aluno_em: null, checkin_personal_em: null, iniciado_em: null, finalizado_em: null,
      expira_em: null, modo_pagamento: o.modo ?? 'organizador', grupo_ate: null, convite_token: null, motivo_cancelamento: null, cancelado_em: null,
      created_at: iso((o.pagoEm ?? o.inicio - 2 * DIA) - 5 * MIN), ...o.extra,
    };
    db.ags.push(a);
    const pagas = a.modo_pagamento === 'organizador' ? [[o.aluno, valor] as [string, number]] : pessoas;
    pagas.forEach(([quem, v], i) => {
      const pagoEm = iso(o.pagoEm ?? o.inicio - 2 * DIA + i * 20 * MIN);
      const g: PagDemo = { id: `${o.id}-pg${i}`, agendamento_id: o.id, pagador_id: quem, finalidade: i === 0 ? 'reserva' : 'minha_cota', valor: v, valor_credito: 0, status: 'pago', codigo_pix: null, expira_em: pagoEm, pago_em: pagoEm, criado_em: pagoEm };
      db.pags.push(g);
      db.cotas.push({
        id: `${o.id}-c${i + 1}`, agendamento_id: o.id, tipo: 'vaga', numero: i + 1, participante_id: quem, pagador_id: quem, pagamento_id: g.id, valor: v, status: 'paga',
        reservada_ate: null, pago_em: pagoEm, cancelada_em: null, reembolso: 0, retido: null, liberar_em: null, liberada_em: null, confirmada_em: null, contestada_em: null, criado_em: pagoEm,
      });
    });
    return a;
  };
  const concluir = (a: AgDemo, fimMs: number, o: { liberar?: boolean; confirmar?: boolean; liberarEm?: number; contestar?: MotivoContestacao } = {}) => {
    a.status = 'concluido';
    a.checkin_aluno_em = iso(ms(a.inicio) - 4 * MIN);
    a.checkin_personal_em = iso(ms(a.inicio) - 9 * MIN);
    a.iniciado_em = iso(ms(a.inicio) + 2 * MIN);
    a.finalizado_em = iso(fimMs);
    for (const c of cotasDe(db, a.id)) {
      c.liberar_em = iso(o.liberarEm ?? fimMs + 24 * HORA);
      if (o.confirmar) c.confirmada_em = iso(fimMs + 30 * MIN);
      if (o.contestar) c.contestada_em = iso(fimMs + 3 * HORA);
      if (o.liberar) {
        c.liberada_em = iso(o.confirmar ? fimMs + 30 * MIN : fimMs + 24 * HORA);
        db.lancs.push({
          id: `${c.id}-l`, personal_id: a.personal_id, tipo: 'treino', valor: cent(c.valor * 0.85), bruto: c.valor, taxa: cent(c.valor * 0.15), agendamento_id: a.id,
          cota_id: c.id, saque_id: null, descricao: 'Treino concluído', criado_em: c.liberada_em,
        });
      }
    }
    if (o.contestar) {
      db.contests.push({ id: `${a.id}-ct`, agendamento_id: a.id, autor_id: a.aluno_id, motivo: o.contestar, descricao: 'O treino terminou 20 minutos antes do combinado.', status: 'aberta', congela: true, resposta: null, criado_em: iso(fimMs + 3 * HORA), resolvido_em: null });
    }
  };

  // ── Lucas (aluno) ──
  // 1) treino com a Camila em instantes: o código aparece no local
  const logo = arred(base + 25 * MIN);
  treinoPago({ id: 'a1', p: p4, aluno: ALUNO_DEMO, inicio: logo, status: 'confirmado', local_tipo: 'parque', local: 'Parque Villa-Lobos — portão 2', codigo: '5831', pagoEm: base - 20 * HORA });

  // 2) aula em grupo com o Rafael: cada um paga a sua parte, falta 1 vaga
  const gIni = hora(0, new Date(base).getHours() + 4);
  const gCriado = base - 25 * MIN;
  const total = cent(p1.preco_hora + p1.preco_pessoa_extra * 2);
  const parte = Math.floor(Math.round((total / 3) * 1e6) / 1e4) / 100;
  const g1 = treinoPago({
    id: 'g1', p: p1, aluno: ALUNO_DEMO, inicio: gIni, status: 'aguardando_grupo', modo: 'individual', codigo: '7315',
    pessoas: [[ALUNO_DEMO, cent(total - parte * 2)], ['marina', parte]], pagoEm: base - 22 * MIN,
    extra: { grupo_ate: iso(Math.min(gCriado + 2 * HORA, gIni - HORA)), convite_token: 'K7M2Q9PX', created_at: iso(gCriado) },
  });
  g1.participantes = 3;
  g1.valor = total;
  const vagaAberta = (agId: string, numero: number, valor: number, criado: number): CotaDemo => ({
    id: `${agId}-c${numero}`, agendamento_id: agId, tipo: 'vaga', numero, participante_id: null, pagador_id: null, pagamento_id: null, valor, status: 'aberta',
    reservada_ate: null, pago_em: null, cancelada_em: null, reembolso: 0, retido: null, liberar_em: null, liberada_em: null, confirmada_em: null, contestada_em: null, criado_em: iso(criado),
  });
  db.cotas.push(vagaAberta('g1', 3, parte, gCriado));

  // convite aberto da Marina (yoga com a Juliana amanhã): o Lucas entra pelo código PRQ7Y4GA
  const yIni = hora(1, 8);
  const yCriado = base - 20 * MIN;
  const yTotal = cent(p2.preco_hora + p2.preco_pessoa_extra * 2);
  const yParte = Math.floor(Math.round((yTotal / 3) * 1e6) / 1e4) / 100;
  const g2 = treinoPago({
    id: 'g2', p: p2, aluno: 'marina', inicio: yIni, status: 'aguardando_grupo', modo: 'individual', local_tipo: 'parque', local: 'Parque Ibirapuera — Praça da Paz',
    pessoas: [['marina', cent(yTotal - yParte * 2)]], pagoEm: base - 18 * MIN,
    extra: { grupo_ate: iso(Math.min(yCriado + 2 * HORA, yIni - HORA)), convite_token: 'PRQ7Y4GA', created_at: iso(yCriado) },
  });
  g2.participantes = 3;
  g2.valor = yTotal;
  db.cotas.push(vagaAberta('g2', 2, yParte, yCriado), vagaAberta('g2', 3, yParte, yCriado));

  // 3) treino de ontem com a Juliana: falta confirmar e avaliar (libera sozinho em 24 h)
  const c1 = treinoPago({ id: 'c1', p: p2, aluno: ALUNO_DEMO, inicio: arred(base - 6 * HORA, HORA), status: 'concluido', local_tipo: 'parque', local: 'Parque Ibirapuera — Praça da Paz', pagoEm: base - 3 * DIA });
  concluir(c1, ms(c1.inicio) + 58 * MIN, { liberarEm: ms(c1.inicio) + 58 * MIN + 24 * HORA });

  // 4) treino antigo com a Camila, confirmado e avaliado
  const a3 = treinoPago({ id: 'a3', p: p4, aluno: ALUNO_DEMO, inicio: hora(-8, 6), status: 'concluido', local_tipo: 'parque', local: 'Parque Villa-Lobos', pagoEm: base - 10 * DIA });
  concluir(a3, ms(a3.inicio) + HORA, { confirmar: true, liberar: true });

  // 5) o Thiago cancelou em cima da hora: Pix devolvido e R$ 10 de crédito
  const x5 = treinoPago({ id: 'x5', p: p3, aluno: ALUNO_DEMO, inicio: hora(-4, 19), status: 'cancelado_personal', pagoEm: base - 6 * DIA });
  x5.motivo_cancelamento = 'cancelado_pelo_personal';
  x5.cancelado_em = iso(ms(x5.inicio) - 6 * HORA);
  const cx = db.cotas.find((c) => c.id === 'x5-c1') as CotaDemo;
  cx.status = 'reembolsada'; cx.reembolso = cx.valor; cx.retido = 0; cx.cancelada_em = x5.cancelado_em;
  db.reembs.push({ id: 'x5-r', agendamento_id: 'x5', pagamento_id: 'x5-pg0', cota_id: cx.id, beneficiario_id: ALUNO_DEMO, valor: cx.valor, valor_credito: 0, motivo: 'cancelado_pelo_personal', status: 'concluido', criado_em: x5.cancelado_em, concluido_em: iso(ms(x5.cancelado_em) + 40 * MIN) });
  db.creditos.push({ id: 'cr1', aluno_id: ALUNO_DEMO, valor: 10, saldo: 10, motivo: 'cancelamento_personal', agendamento_id: 'x5', expira_em: iso(ms(x5.cancelado_em) + 90 * DIA), criado_em: x5.cancelado_em });

  // ── Rafael (personal) ──
  // treino que começou agora com a Ana: ela já chegou e mostra o código
  const r0 = treinoPago({ id: 'r0', p: p1, aluno: 'x0', inicio: arred(base - 10 * MIN), status: 'confirmado', codigo: CODIGO_DEMO, pagoEm: base - 26 * HORA });
  r0.checkin_aluno_em = iso(base - 12 * MIN);
  treinoPago({ id: 'r1', p: p1, aluno: 'x1', inicio: hora(1, 7), status: 'confirmado', pagoEm: base - 5 * HORA });
  treinoPago({ id: 'r2', p: p1, aluno: 'x3', inicio: hora(2, 18), status: 'confirmado', local_tipo: 'domicilio', local: 'Rua Haddock Lobo, 595 — apto 82', pagoEm: base - 2 * HORA });
  const outros = ['x0', 'x1', 'x2', 'x3'];
  [-1, -2, -3, -5, -7, -9, -12, -15, -19, -23, -26].forEach((d, i) => {
    const a = treinoPago({ id: `h${i}`, p: p1, aluno: outros[i % 4], inicio: hora(d, 7 + (i % 4) * 3), status: 'concluido', pagoEm: hora(d - 2, 12) });
    const fim = ms(a.inicio) + 60 * MIN;
    if (i === 0) concluir(a, fim, { liberarEm: fim + 24 * HORA });
    else if (i === 1) { a.aluno_id = 'x2'; db.cotas.filter((c) => c.agendamento_id === a.id).forEach((c) => { c.participante_id = 'x2'; c.pagador_id = 'x2'; }); db.pags.filter((g) => g.agendamento_id === a.id).forEach((g) => { g.pagador_id = 'x2'; }); concluir(a, fim, { contestar: 'incompleto' }); }
    else concluir(a, fim, { liberar: true, confirmar: i % 3 === 0 });
  });
  db.recebimento[p1.id] = { titular: 'Rafael Mendes', cpf: '52998224725', chave_tipo: 'email', chave: 'rafael@exemplo.com' };
  db.saques.push({ id: 's1', personal_id: p1.id, valor: 600, status: 'pago', chave_pix_mascarada: 'ra***@exemplo.com', solicitado_em: iso(base - 6 * DIA), processado_em: iso(base - 6 * DIA + 3 * HORA) });
  db.lancs.push({ id: 's1-l', personal_id: p1.id, tipo: 'saque', valor: -600, bruto: null, taxa: null, agendamento_id: null, cota_id: null, saque_id: 's1', descricao: 'Saque via Pix', criado_em: iso(base - 6 * DIA) });

  db.avaliacoes = [
    { id: 'r1', aluno_id: 'x1', aluno_nome: 'Ana Beatriz', personal_id: 'p1', agendamento_id: 'h4', nota: 5, comentario: 'Treino excelente, muito atencioso com a técnica!', created_at: iso(base - 12 * DIA) },
    { id: 'r2', aluno_id: 'x2', aluno_nome: 'Pedro H.', personal_id: 'p1', agendamento_id: 'h6', nota: 5, comentario: 'Mudou minha forma de treinar. Recomendo.', created_at: iso(base - 20 * DIA) },
    { id: 'r3', aluno_id: 'x3', aluno_nome: 'Marcos V.', personal_id: 'p1', agendamento_id: 'h8', nota: 4, comentario: 'Ótimo profissional, pontual.', created_at: iso(base - 30 * DIA) },
    { id: 'r4', aluno_id: 'x4', aluno_nome: 'Fernanda L.', personal_id: 'p2', agendamento_id: 'w', nota: 5, comentario: 'Aula de yoga super acolhedora', created_at: iso(base - 9 * DIA) },
    { id: 'r5', aluno_id: ALUNO_DEMO, aluno_nome: 'Lucas Almeida', personal_id: 'p4', agendamento_id: 'a3', nota: 5, comentario: 'Corrida incrível!', created_at: iso(base - 7 * DIA) },
  ];
  db.mensagens = {
    a1: [{ id: 'm1', agendamento_id: 'a1', autor_id: p4.profile_id, texto: 'Oi, Lucas! Te espero no portão 2 do Villa-Lobos. Leve água e um boné.', criado_em: iso(base - 3 * HORA) }],
    g1: [
      { id: 'm2', agendamento_id: 'g1', autor_id: ALUNO_DEMO, texto: 'Rafa, fechei a turma! A Marina já pagou, o Tiago paga hoje.', criado_em: iso(base - 18 * MIN) },
      { id: 'm3', agendamento_id: 'g1', autor_id: p1.profile_id, texto: 'Perfeito! Vou montar um circuito para os três.', criado_em: iso(base - 15 * MIN) },
    ],
  };
  return db;
}
