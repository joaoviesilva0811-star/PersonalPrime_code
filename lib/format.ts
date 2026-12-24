export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const nomeDiaSemana = (d: Date) => DIAS[d.getDay()];
export const nomeMes = (d: Date) => MESES[d.getMonth()];
export const MESES_LONGOS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

export const hhmm = (d: Date | string) => {
  const x = new Date(d);
  return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};
/** "sex, 12 dez"; o ano aparece só quando não é o ano corrente ("dom, 10 out 2027"). */
export const dataCurta = (d: Date | string) => {
  const x = new Date(d);
  const ano = x.getFullYear() !== new Date().getFullYear() ? ` ${x.getFullYear()}` : '';
  return `${nomeDiaSemana(x)}, ${x.getDate()} ${nomeMes(x)}${ano}`;
};
/** Só o dia e o mês, sem o dia da semana (validades): "24 dez" ou "24 dez 2027". */
export const diaMes = (d: Date | string) => dataCurta(d).replace(/^[^,]+, /, '');
export const dataHora = (d: Date | string) => `${dataCurta(d)} · ${hhmm(d)}`;

export const mmss = (s: number) => {
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Nota com uma casa e vírgula: "4,9". */
export const nota1 = (v: number) => v.toFixed(1).replace('.', ',');
export const km = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
/** Só o nome do lugar, para onde não cabe o endereço: "Smart Fit — Av. Paulista" vira "Smart Fit". */
export const lugarCurto = (nome: string) => nome.split(/\s+[—–-]\s+/)[0].trim();
export const iniciais = (nome: string) =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

/** "em 25 min", "hoje às 18:00", "amanhã às 07:30", "sex, 12 dez às 09:00". */
export function quando(d: Date | string, agora = new Date()): string {
  const x = new Date(d);
  const min = Math.round((x.getTime() - agora.getTime()) / 60000);
  if (min > 0 && min < 60) return `em ${min} min`;
  if (min <= 0 && min > -180) return `começou às ${hhmm(x)}`;
  const dia = (a: Date) => new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const dif = Math.round((dia(x) - dia(agora)) / 86400000);
  if (dif === 0) return `hoje às ${hhmm(x)}`;
  if (dif === 1) return `amanhã às ${hhmm(x)}`;
  if (dif === -1) return `ontem às ${hhmm(x)}`;
  return `${dataCurta(x)} às ${hhmm(x)}`;
}

/** "Hoje", "Amanhã", "Ontem" ou "Sex, 12 dez". */
export function diaRelativo(d: Date | string, agora = new Date()): string {
  const x = new Date(d);
  const dia = (a: Date) => new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const dif = Math.round((dia(x) - dia(agora)) / 86400000);
  if (dif === 0) return 'Hoje';
  if (dif === 1) return 'Amanhã';
  if (dif === -1) return 'Ontem';
  const s = dataCurta(x);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Tempo restante legível: "2 d 4 h", "3 h 05 min", "12:09". */
export function restante(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  if (s >= 86400) { const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); return h ? `${d} d ${h} h` : `${d} d`; }
  if (s >= 3600) { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h} h ${String(m).padStart(2, '0')} min`; }
  return mmss(s);
}

/** "R$ 85" quando não há centavos; "R$ 85,50" quando há. */
export const brlCurto = (v: number) => (Number.isInteger(Math.round(v * 100) / 100) ? brl(v).replace(/,00$/, '') : brl(v));

export const LOCAL_TIPO: Record<'academia' | 'parque' | 'domicilio' | 'online', string> = {
  academia: 'Academia', parque: 'Ao ar livre', domicilio: 'Em casa', online: 'Online',
};
