import { create } from 'zustand';
import { api } from '@/lib/api';
import { etapaDe, type Etapa } from '@/lib/jornada';
import type { Agendamento } from '@/types';

interface Jornada {
  /** null enquanto a lista não chega: nada pulsa nem convida sem saber em que ponto a pessoa está. */
  etapa: Etapa | null;
  treinos: Agendamento[];
  carregar: () => Promise<void>;
  limpar: () => void;
}

/**
 * Os treinos do aluno, compartilhados pela barra de abas, pelo Início, por Treinar e pelo perfil do
 * personal, que chamam para a primeira aula até ela ser marcada.
 */
export const useJornada = create<Jornada>((set) => ({
  etapa: null,
  treinos: [],
  carregar: async () => {
    try {
      const treinos = await api.listMeusAgendamentos();
      set({ treinos, etapa: etapaDe(treinos) });
    } catch { /* sem rede: mantém o que já se sabia */ }
  },
  limpar: () => set({ etapa: null, treinos: [] }),
}));
