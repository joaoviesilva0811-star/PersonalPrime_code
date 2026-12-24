import type { IconName } from '@/components/ui/Icon';
import type { Objeto } from '@/components/brand/Objeto3D';
import type { Accent } from '@/theme/colors';

export interface Modalidade { nome: string; curto: string; icon: IconName; cor: Accent; objeto: Objeto }

/** Cada modalidade tem ícone e objeto 3D próprios; os tons alternam entre verde e branco. */
export const MODALIDADES: Modalidade[] = [
  { nome: 'Musculação', curto: 'Musculação', icon: 'barbell', cor: 'verde', objeto: 'halter' },
  { nome: 'Hipertrofia', curto: 'Hipertrofia', icon: 'dumbbell', cor: 'branco', objeto: 'barra' },
  { nome: 'Funcional', curto: 'Funcional', icon: 'kettlebell', cor: 'agua', objeto: 'kettlebell' },
  { nome: 'HIIT', curto: 'HIIT', icon: 'flame', cor: 'branco', objeto: 'cronometro' },
  { nome: 'Corrida', curto: 'Corrida', icon: 'runner', cor: 'verde', objeto: 'tenis' },
  { nome: 'Yoga', curto: 'Yoga', icon: 'lotus', cor: 'agua', objeto: 'tapete' },
  { nome: 'Pilates', curto: 'Pilates', icon: 'ring', cor: 'verde', objeto: 'bola' },
  { nome: 'Emagrecimento', curto: 'Emagrecer', icon: 'scale', cor: 'branco', objeto: 'balanca' },
  { nome: 'Boxe', curto: 'Boxe', icon: 'glove', cor: 'agua', objeto: 'luva' },
  { nome: 'Crossfit', curto: 'Crossfit', icon: 'box', cor: 'branco', objeto: 'caixote' },
  { nome: 'Nutrição esportiva', curto: 'Nutrição', icon: 'leaf', cor: 'verde', objeto: 'maca' },
];

const PADRAO: Modalidade = { nome: '', curto: '', icon: 'activity', cor: 'verde', objeto: 'halter' };

export function modalidade(nome: string): Modalidade {
  const n = nome.trim().toLowerCase();
  return MODALIDADES.find((m) => m.nome.toLowerCase() === n) ?? { ...PADRAO, nome, curto: nome };
}

export const ESPECIALIDADES = MODALIDADES.map((m) => m.nome);
