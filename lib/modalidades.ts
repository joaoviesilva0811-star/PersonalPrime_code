import type { IconName } from '@/components/ui/Icon';
import type { Accent } from '@/theme/colors';

export interface Modalidade { nome: string; curto: string; icon: IconName; cor: Accent }

/** Cada modalidade tem ícone próprio; os tons alternam entre verde e branco. */
export const MODALIDADES: Modalidade[] = [
  { nome: 'Musculação', curto: 'Musculação', icon: 'barbell', cor: 'verde' },
  { nome: 'Hipertrofia', curto: 'Hipertrofia', icon: 'dumbbell', cor: 'branco' },
  { nome: 'Funcional', curto: 'Funcional', icon: 'kettlebell', cor: 'verde' },
  { nome: 'HIIT', curto: 'HIIT', icon: 'flame', cor: 'branco' },
  { nome: 'Corrida', curto: 'Corrida', icon: 'runner', cor: 'verde' },
  { nome: 'Yoga', curto: 'Yoga', icon: 'lotus', cor: 'branco' },
  { nome: 'Pilates', curto: 'Pilates', icon: 'ring', cor: 'verde' },
  { nome: 'Emagrecimento', curto: 'Emagrecer', icon: 'scale', cor: 'branco' },
  { nome: 'Boxe', curto: 'Boxe', icon: 'glove', cor: 'verde' },
  { nome: 'Crossfit', curto: 'Crossfit', icon: 'box', cor: 'branco' },
  { nome: 'Nutrição esportiva', curto: 'Nutrição', icon: 'leaf', cor: 'verde' },
];

const PADRAO: Modalidade = { nome: '', curto: '', icon: 'activity', cor: 'verde' };

export function modalidade(nome: string): Modalidade {
  const n = nome.trim().toLowerCase();
  return MODALIDADES.find((m) => m.nome.toLowerCase() === n) ?? { ...PADRAO, nome, curto: nome };
}

export const ESPECIALIDADES = MODALIDADES.map((m) => m.nome);
