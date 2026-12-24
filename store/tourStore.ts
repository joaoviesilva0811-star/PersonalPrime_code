import { create } from 'zustand';
import type { Role } from '@/types';

interface Tour {
  /** Papel do tutorial em andamento; null quando não há nenhum. */
  ativo: Role | null;
  passo: number;
  iniciar: (r: Role) => void;
  ir: (n: number) => void;
  fechar: () => void;
}

/** Tutorial em andamento. Começa sozinho na conta nova e de novo quando a pessoa pede no Perfil. */
export const useTour = create<Tour>((set) => ({
  ativo: null,
  passo: 0,
  iniciar: (ativo) => set({ ativo, passo: 0 }),
  ir: (passo) => set({ passo }),
  fechar: () => set({ ativo: null, passo: 0 }),
}));
