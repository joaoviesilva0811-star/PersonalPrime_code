/**
 * Regras de negócio PURAS (sem React, sem rede) — testáveis em __tests__/rules.test.ts.
 * Obs.: a comissão e o reembolso reais são calculados no servidor (Edge Functions /
 * colunas geradas). Aqui ficam apenas as versões de PRÉVIA exibidas na interface.
 */
import type { LatLng } from '@/types';

export const COMISSAO_PLATAFORMA = 0.15; // RN03
export const REPASSE_PERSONAL = 0.85; // RN03
export const MAX_PARTICIPANTES = 4; // RN14
export const RESERVA_EXPIRA_MIN = 15; // RN11
export const CHECKIN_RAIO_M = 50; // RN09
export const SOS_PRESS_MS = 1200; // RN12
export const SHARE_VALIDADE_H = 4; // RN13
export const TOLERANCIA_ATRASO_MIN = 15; // RN08
export const CANCEL_LIMITE_H = 2; // RN05/06

/** RN04 — divisão arredondada para cima no centavo. */
export function dividirValor(total: number, n: number): number {
  const p = Math.min(Math.max(Math.floor(n), 1), MAX_PARTICIPANTES);
  // evita erro de ponto flutuante (ex.: 100/3*100 = 3333.3333…)
  return Math.ceil(Math.round((total / p) * 1e6) / 1e4) / 100;
}

export function previewRepasse(valor: number) {
  const plataforma = Math.round(valor * COMISSAO_PLATAFORMA * 100) / 100;
  return { personal: Math.round((valor - plataforma) * 100) / 100, plataforma };
}

/** RN05/RN06 — reembolso quando o ALUNO cancela. */
export function reembolsoCancelamentoAluno(valor: number, inicio: Date, agora: Date = new Date()) {
  const horas = (inicio.getTime() - agora.getTime()) / 3_600_000;
  const pct = horas >= CANCEL_LIMITE_H ? 1 : 0.5;
  return { pct, valor: Math.round(valor * pct * 100) / 100 };
}

/** RN07 — personal cancela: sempre reembolso total. */
export function reembolsoCancelamentoPersonal(valor: number) {
  return { pct: 1, valor };
}

/** RN08 — personal ausente após a tolerância. */
export function personalAusente(inicio: Date, checkinPersonal: Date | null, agora: Date = new Date()) {
  if (checkinPersonal) return false;
  return agora.getTime() - inicio.getTime() > TOLERANCIA_ATRASO_MIN * 60_000;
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

/** RN09 */
export function dentroDoRaio(pos: LatLng, ponto: LatLng, raio = CHECKIN_RAIO_M) {
  return distanciaMetros(pos, ponto) <= raio;
}

/** RN11 */
export function expiracaoReserva(criadoEm: Date = new Date()): Date {
  return new Date(criadoEm.getTime() + RESERVA_EXPIRA_MIN * 60_000);
}
export function reservaExpirada(expiraEm: string | Date, agora: Date = new Date()) {
  return new Date(expiraEm).getTime() <= agora.getTime();
}

/** RN13 */
export function expiracaoCompartilhamento(agora: Date = new Date()): Date {
  return new Date(agora.getTime() + SHARE_VALIDADE_H * 3_600_000);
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

// ---------- datas (sempre fuso LOCAL — nunca toISOString p/ comparar dia) ----------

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

/** Slots de 1h entre 06:00 e 21:00 (início do último slot). */
export const HORA_PRIMEIRO_SLOT = 6;
export const HORA_ULTIMO_SLOT = 21;

export function gerarSlots(dia: Date, ocupados: Date[], agora: Date = new Date()) {
  const out: { hora: number; inicio: Date; livre: boolean }[] = [];
  for (let h = HORA_PRIMEIRO_SLOT; h <= HORA_ULTIMO_SLOT; h++) {
    const inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, 0, 0, 0);
    const passou = inicio.getTime() <= agora.getTime();
    const ocupado = ocupados.some((o) => o.getTime() === inicio.getTime());
    out.push({ hora: h, inicio, livre: !passou && !ocupado });
  }
  return out;
}

export function proximosDias(n = 30, base: Date = new Date()): Date[] {
  const b = inicioDoDia(base);
  return Array.from({ length: n }, (_, i) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + i));
}
