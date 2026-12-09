/**
 * Regras de negócio PURAS (sem React, sem rede), testáveis em __tests__/rules.test.ts.
 * O servidor decide de verdade (funções do banco em supabase/migrations); aqui ficam as mesmas
 * regras para a prévia na tela e para o modo de prévia offline.
 */
import type { ChavePixTipo, LatLng } from '@/types';

export const COMISSAO_PLATAFORMA = 0.15;
export const REPASSE_PERSONAL = 0.85;
export const MAX_PARTICIPANTES = 4;
/** Prazo para pagar o Pix da reserva (o mínimo aceito pelo gateway). */
export const RESERVA_EXPIRA_MIN = 30;
export const CHECKIN_RAIO_M = 50;
export const SOS_PRESS_MS = 1200;
export const SHARE_VALIDADE_H = 4;
export const TOLERANCIA_ATRASO_MIN = 15;
/** Cancelamento do aluno: com 2 h ou mais, 100%; até 30 min antes, 50%; depois, 0%. */
export const CANCEL_TOTAL_H = 2;
export const CANCEL_PARCIAL_MIN = 30;
/** Personal que cancela um treino pago com menos de 24 h gera crédito ao aluno e ocorrência. */
export const CANCEL_PERSONAL_LIMITE_H = 24;
export const CREDITO_FALHA_PERSONAL = 10;
export const CREDITO_VALIDADE_DIAS = 90;
export const ANTECEDENCIA_MIN = 30;
export const ANTECEDENCIA_INDIVIDUAL_MIN = 90;
export const ANTECEDENCIA_MAX_DIAS = 60;
/** O grupo fecha até 2 h depois da reserva e, no máximo, 1 h antes do treino. */
export const GRUPO_PRAZO_H = 2;
export const GRUPO_FECHA_ANTES_H = 1;
/** O código de início aparece no local, a partir de 30 min antes. */
export const CODIGO_ABRE_MIN = 30;
export const CODIGO_TENTATIVAS = 5;
export const CODIGO_BLOQUEIO_MIN = 10;
/** Liberação ao personal: 24 h após o treino (48 h nos 5 primeiros). */
export const LIBERACAO_H = 24;
export const LIBERACAO_NOVATO_H = 48;
export const NOVATO_TREINOS = 5;
export const SAQUE_MINIMO = 20;
export const AUSENCIA_PRAZO_H = 2;
export const OCORRENCIAS_SUSPENSAO = 3;
export const SUSPENSAO_DIAS = 7;

const MIN = 60_000;
const HORA = 3_600_000;
const cent = (v: number) => Math.round(v * 100) / 100;

// ---------- preço ----------

/** Valor do treino para n pessoas: a sessão + o acréscimo de cada pessoa a mais. */
export function precoSessao(base: number, extra: number, n: number): number {
  const p = Math.min(Math.max(Math.floor(n), 1), MAX_PARTICIPANTES);
  return cent(base + extra * (p - 1));
}

/** Cada um paga a sua parte: convidados pagam o valor cheio no centavo; o organizador fica com a sobra. */
export function partesIndividuais(total: number, n: number) {
  const p = Math.min(Math.max(Math.floor(n), 1), MAX_PARTICIPANTES);
  const convidado = Math.floor(Math.round((total / p) * 1e6) / 1e4) / 100;
  return { convidado, organizador: cent(total - convidado * (p - 1)) };
}

/** 85% para o personal, 15% para a plataforma. */
export function previewRepasse(valor: number) {
  const plataforma = cent(valor * COMISSAO_PLATAFORMA);
  return { personal: cent(valor - plataforma), plataforma };
}

// ---------- cancelamento ----------

export function pctReembolsoAluno(inicio: Date, agora: Date = new Date()): number {
  const falta = inicio.getTime() - agora.getTime();
  if (falta >= CANCEL_TOTAL_H * HORA) return 1;
  if (falta >= CANCEL_PARCIAL_MIN * MIN) return 0.5;
  return 0;
}

export function reembolsoCancelamentoAluno(valor: number, inicio: Date, agora: Date = new Date()) {
  const pct = pctReembolsoAluno(inicio, agora);
  return { pct, valor: cent(valor * pct) };
}

/** A faixa atual e quando ela muda, para a tela explicar o reembolso antes de cancelar. */
export function faixaCancelamento(inicio: Date, agora: Date = new Date()) {
  const pct = pctReembolsoAluno(inicio, agora);
  const muda = pct === 1 ? new Date(inicio.getTime() - CANCEL_TOTAL_H * HORA)
    : pct === 0.5 ? new Date(inicio.getTime() - CANCEL_PARCIAL_MIN * MIN) : null;
  return { pct, ate: muda, depois: pct === 1 ? 0.5 : pct === 0.5 ? 0 : null };
}

/** Personal cancela: reembolso total sempre; com menos de 24 h, mais R$ 10 de crédito a cada pagante. */
export function reembolsoCancelamentoPersonal(valor: number, inicio?: Date, agora: Date = new Date()) {
  const tardio = !!inicio && inicio.getTime() - agora.getTime() < CANCEL_PERSONAL_LIMITE_H * HORA;
  return { pct: 1, valor, credito: tardio ? CREDITO_FALHA_PERSONAL : 0, tardio };
}

// ---------- no dia do treino ----------

/** Personal ausente depois da tolerância de 15 minutos. */
export function personalAusente(inicio: Date, checkinPersonal: Date | null, agora: Date = new Date()) {
  if (checkinPersonal) return false;
  return agora.getTime() - inicio.getTime() > TOLERANCIA_ATRASO_MIN * MIN;
}

/** A ausência da outra parte pode ser registrada depois da tolerância e até 2 h após o fim. */
export function janelaAusencia(inicio: Date, fim: Date, agora: Date = new Date()): 'cedo' | 'aberta' | 'encerrada' {
  if (agora.getTime() < inicio.getTime() + TOLERANCIA_ATRASO_MIN * MIN) return 'cedo';
  if (agora.getTime() > fim.getTime() + AUSENCIA_PRAZO_H * HORA) return 'encerrada';
  return 'aberta';
}

/** O código (e o check-in) valem de 30 min antes do início até o fim do horário. */
export function janelaCodigo(inicio: Date, fim: Date, agora: Date = new Date()): 'cedo' | 'aberta' | 'encerrada' {
  if (agora.getTime() < inicio.getTime() - CODIGO_ABRE_MIN * MIN) return 'cedo';
  if (agora.getTime() > fim.getTime()) return 'encerrada';
  return 'aberta';
}

export function horasLiberacao(treinosConcluidos: number) {
  return treinosConcluidos < NOVATO_TREINOS ? LIBERACAO_NOVATO_H : LIBERACAO_H;
}

/** Haversine em metros. */
export function distanciaMetros(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function dentroDoRaio(pos: LatLng, ponto: LatLng, raio = CHECKIN_RAIO_M) {
  return distanciaMetros(pos, ponto) <= raio;
}

// ---------- reserva e grupo ----------

export function expiracaoReserva(criadoEm: Date = new Date()): Date {
  return new Date(criadoEm.getTime() + RESERVA_EXPIRA_MIN * MIN);
}
export function reservaExpirada(expiraEm: string | Date, agora: Date = new Date()) {
  return new Date(expiraEm).getTime() <= agora.getTime();
}

/** Prazo para o grupo fechar: 2 h depois da reserva, nunca depois de 1 h antes do treino. */
export function grupoAte(criadoEm: Date, inicio: Date): Date {
  return new Date(Math.min(criadoEm.getTime() + GRUPO_PRAZO_H * HORA, inicio.getTime() - GRUPO_FECHA_ANTES_H * HORA));
}

/** Pagamento por pessoa precisa de tempo para os convidados pagarem. */
export function podePagamentoIndividual(inicio: Date, agora: Date = new Date()) {
  return inicio.getTime() >= agora.getTime() + ANTECEDENCIA_INDIVIDUAL_MIN * MIN;
}

/** Código do convite como o banco guarda: só letras e números, em maiúsculas. */
export function normalizarConvite(txt: string) {
  return txt.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export function expiracaoCompartilhamento(agora: Date = new Date()): Date {
  return new Date(agora.getTime() + SHARE_VALIDADE_H * HORA);
}

// ---------- chat protegido ----------

/** Mesma checagem do banco: barra contatos e pagamentos por fora antes de enviar. */
export function filtroChat(texto: string): string | null {
  const t = texto.toLowerCase();
  if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+/.test(t)) return 'Por segurança, não compartilhe e-mail no chat. Combine tudo por aqui.';
  if (/(https?:\/\/|www\.)/.test(t) || /\b[a-z0-9-]{2,}\.(com|net|org|br|me|io|app|link|ly|gg|co|info|site|online|store|shop|bio)\b/.test(t)) {
    return 'Links não são permitidos no chat.';
  }
  if (/[0-9]{9,}/.test(t.replace(/[\s().+-]/g, ''))) {
    return 'Não compartilhe telefone, CPF ou dados bancários no chat. Pagamento por fora não tem garantia nem reembolso.';
  }
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(t)) return 'Chave Pix não pode ser enviada no chat. Pague sempre pelo app.';
  if (/(^|\s)@[a-z0-9_.]{3,}/.test(t)) return 'Não compartilhe perfis de redes sociais no chat.';
  return null;
}

// ---------- validações de cadastro ----------

export function senhaForte(s: string) {
  const checks = {
    tamanho: s.length >= 8,
    maiuscula: /[A-Z]/.test(s),
    numero: /\d/.test(s),
    especial: /[^A-Za-z0-9]/.test(s),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { ...checks, score, ok: score === 4 };
}

export function validarCPF(cpf: string): boolean {
  const d = cpf.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export function formatarCPF(t: string): string {
  const d = t.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Mesmas regras do banco para a chave Pix de recebimento. Devolve o erro ou null. */
export function validarChavePix(tipo: ChavePixTipo, chave: string, cpfTitular: string): string | null {
  const v = chave.trim();
  if (tipo === 'cpf') return v.replace(/\D/g, '') === cpfTitular.replace(/\D/g, '') ? null : 'A chave CPF precisa ser o CPF do titular.';
  if (tipo === 'email') return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.toLowerCase()) ? null : 'E-mail da chave Pix inválido.';
  if (tipo === 'telefone') {
    let d = v.replace(/\D/g, '');
    if (/^55\d{10,11}$/.test(d)) d = d.slice(2);
    return /^[1-9]{2}9?\d{8}$/.test(d) ? null : 'Telefone da chave Pix inválido.';
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v.toLowerCase()) ? null : 'Chave aleatória inválida.';
}

/** CREF: 6 dígitos + "-G" (graduado) ou "-P" (provisionado) + "/UF". */
export function validarCREF(cref: string): boolean {
  return /^\d{5,6}-[GP]\/[A-Z]{2}$/.test(cref.trim().toUpperCase());
}

export function validarTelefoneBR(t: string): boolean {
  const d = t.replace(/\D/g, '');
  return d.length === 11 && /^[1-9]{2}9\d{8}$/.test(d);
}

export function formatarTelefone(t: string): string {
  const d = t.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function validarEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
}

// ---------- datas (sempre fuso LOCAL, nunca toISOString para comparar dia) ----------

export function chaveDia(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
export function mesmoDia(a: Date, b: Date) {
  return chaveDia(a) === chaveDia(b);
}
export function inicioDoDia(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Slots de 1 h entre 06:00 e 21:00 (início do último slot). */
export const HORA_PRIMEIRO_SLOT = 6;
export const HORA_ULTIMO_SLOT = 21;

export interface Intervalo { inicio: Date; fim: Date }

/** Livre = com 30 min de antecedência, até 60 dias, sem cruzar outro treino do personal. */
export function gerarSlots(dia: Date, ocupados: Intervalo[], agora: Date = new Date()) {
  const out: { hora: number; inicio: Date; livre: boolean; ocupado: boolean }[] = [];
  const minimo = agora.getTime() + ANTECEDENCIA_MIN * MIN;
  const maximo = agora.getTime() + ANTECEDENCIA_MAX_DIAS * 24 * HORA;
  for (let h = HORA_PRIMEIRO_SLOT; h <= HORA_ULTIMO_SLOT; h++) {
    const inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, 0, 0, 0);
    const fim = inicio.getTime() + HORA;
    const ocupado = ocupados.some((o) => o.inicio.getTime() < fim && o.fim.getTime() > inicio.getTime());
    const noPrazo = inicio.getTime() >= minimo && inicio.getTime() <= maximo;
    out.push({ hora: h, inicio, livre: noPrazo && !ocupado, ocupado });
  }
  return out;
}

export function proximosDias(n = 30, base: Date = new Date()): Date[] {
  const b = inicioDoDia(base);
  return Array.from({ length: n }, (_, i) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + i));
}
