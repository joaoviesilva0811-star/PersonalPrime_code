import type { IconName } from '@/components/ui/Icon';
import type { Accent } from '@/theme/colors';

export interface Modalidade { nome: string; curto: string; icon: IconName; cor: Accent }

/** Cada modalidade tem ícone e cor próprios: é assim que o catálogo fica legível de relance. */
export const MODALIDADES: Modalidade[] = [
  { nome: 'Musculação', curto: 'Musculação', icon: 'barbell', cor: 'prime' },
  { nome: 'Hipertrofia', curto: 'Hipertrofia', icon: 'dumbbell', cor: 'lime' },
  { nome: 'Funcional', curto: 'Funcional', icon: 'kettlebell', cor: 'aqua' },
  { nome: 'HIIT', curto: 'HIIT', icon: 'flame', cor: 'ember' },
  { nome: 'Corrida', curto: 'Corrida', icon: 'runner', cor: 'sky' },
  { nome: 'Yoga', curto: 'Yoga', icon: 'lotus', cor: 'rose' },
  { nome: 'Pilates', curto: 'Pilates', icon: 'ring', cor: 'sand' },
  { nome: 'Emagrecimento', curto: 'Emagrecer', icon: 'scale', cor: 'gold' },
  { nome: 'Boxe', curto: 'Boxe', icon: 'glove', cor: 'flare' },
  { nome: 'Crossfit', curto: 'Crossfit', icon: 'box', cor: 'ember' },
  { nome: 'Nutrição esportiva', curto: 'Nutrição', icon: 'leaf', cor: 'lime' },
];

const PADRAO: Modalidade = { nome: '', curto: '', icon: 'activity', cor: 'prime' };

export function modalidade(nome: string): Modalidade {
  const n = nome.trim().toLowerCase();
  return MODALIDADES.find((m) => m.nome.toLowerCase() === n) ?? { ...PADRAO, nome, curto: nome };
}

export const ESPECIALIDADES = MODALIDADES.map((m) => m.nome);
