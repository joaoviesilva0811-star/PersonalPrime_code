import { create } from 'zustand';
import { api } from '@/lib/api';
import type { PersonalResumo } from '@/types';

interface Sinal {
  /** Folha de ligar e desligar aberta. Ela vale para todas as abas do personal. */
  aberta: boolean;
  /** null até o perfil chegar. */
  ativo: boolean | null;
  local: string | null;
  /** CREF ainda em análise: o perfil não aparece no mapa. */
  emAnalise: boolean;
  /** Muda a cada gravação, para o painel recarregar. */
  versao: number;
  abrir: () => void;
  fechar: () => void;
  sincronizar: (p: PersonalResumo | null) => void;
  salvar: (ativo: boolean, local: string) => Promise<void>;
}

/** Sinal Verde do personal: o botão do meio da barra e o painel mostram e mudam o mesmo estado. */
export const useSinal = create<Sinal>((set) => ({
  aberta: false,
  ativo: null,
  local: null,
  emAnalise: false,
  versao: 0,
  abrir: () => set({ aberta: true }),
  fechar: () => set({ aberta: false }),
  sincronizar: (p) => set({ ativo: p ? p.sinal_verde_ativo : null, local: p?.sinal_verde_local ?? null, emAnalise: p?.cref_validado === false }),
  salvar: async (ativo, local) => {
    await api.atualizarPersonal({ sinal_verde_ativo: ativo, sinal_verde_local: ativo ? local : null });
    set((s) => ({ ativo, local: ativo ? local : null, versao: s.versao + 1 }));
  },
}));
