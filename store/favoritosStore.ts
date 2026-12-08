import { create } from 'zustand';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';

interface Favoritos {
  ids: string[];
  carregado: boolean;
  carregar: () => Promise<void>;
  /** Troca na hora e confirma no servidor; se falhar, volta como estava. */
  alternar: (personalId: string) => Promise<boolean>;
  limpar: () => void;
}

export const useFavoritos = create<Favoritos>((set, get) => ({
  ids: [],
  carregado: false,
  carregar: async () => {
    try { set({ ids: await api.listFavoritos(), carregado: true }); } catch { set({ carregado: true }); }
  },
  alternar: async (id) => {
    const antes = get().ids;
    const agora = antes.includes(id) ? antes.filter((x) => x !== id) : [id, ...antes];
    set({ ids: agora });
    try {
      const fav = await api.alternarFavorito(id);
      set((s) => ({ ids: fav ? (s.ids.includes(id) ? s.ids : [id, ...s.ids]) : s.ids.filter((x) => x !== id) }));
      return fav;
    } catch (e) {
      set({ ids: antes });
      throw e;
    }
  },
  limpar: () => set({ ids: [], carregado: false }),
}));

// troca de conta: os favoritos são de quem está logado
let dono: string | null = null;
useAuth.subscribe((s) => {
  const id = s.user?.id ?? null;
  if (id !== dono) { dono = id; useFavoritos.getState().limpar(); }
});
