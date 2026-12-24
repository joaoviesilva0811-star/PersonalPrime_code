import { create } from 'zustand';
import type { AppUser, LatLng } from '@/types';
import { ALUNO_DEMO, PERSONAL_DEMO, criarSeed, rotina, type DemoDB } from '@/lib/demoEngine';
import { VERSAO_DOCS } from '@/lib/legal';

/** Na prévia, as contas já aceitaram a versão atual dos documentos. */
const ACEITE_DEMO = `${VERSAO_DOCS}T13:00:00.000Z`;

/** Contas da prévia offline (EXPO_PUBLIC_PREVIEW=1). Em produção nada daqui é usado. */
export const DEMO_ALUNO: AppUser = {
  id: ALUNO_DEMO, role: 'aluno', nome: 'Lucas Almeida', email: 'lucas.almeida@exemplo.com',
  telefone: '(11) 98888-7777', avatar_url: 'https://i.pravatar.cc/300?img=33',
  nome_emergencia: 'Marina Almeida', telefone_emergencia: '(11) 97777-6666', telefoneVerificado: true, contratoAceitoEm: ACEITE_DEMO,
};
export const DEMO_PERSONAL: AppUser = {
  id: PERSONAL_DEMO, role: 'personal', nome: 'Rafael Mendes', email: 'rafael.mendes@exemplo.com',
  telefone: '(11) 99999-1111', avatar_url: 'https://i.pravatar.cc/400?img=12',
  nome_emergencia: 'Carla Mendes', telefone_emergencia: '(11) 96666-5555', personalId: 'p1', telefoneVerificado: true, contratoAceitoEm: ACEITE_DEMO,
};

interface DemoState {
  db: DemoDB;
  /** Sobe a cada mudança: é o que as telas escutam. */
  versao: number;
  posicaoPersonal: Record<string, LatLng>;
  /** Roda uma função do simulador sobre o banco da prévia e avisa quem está ouvindo. */
  run: <T>(fn: (db: DemoDB) => T) => T;
  reset: () => void;
}

export const useDemoStore = create<DemoState>((set, get) => ({
  db: criarSeed(),
  versao: 0,
  posicaoPersonal: {},
  run: (fn) => {
    try {
      return fn(get().db);
    } finally {
      set((s) => ({ versao: s.versao + 1 }));
    }
  },
  reset: () => set((s) => ({ db: criarSeed(), versao: s.versao + 1, posicaoPersonal: {} })),
}));

/** Conta nova de personal na prévia: igual à do servidor, sem fotos, no ponto inicial do mapa e com o CREF em análise. */
export function criarPersonalDemo(profileId: string, d: { nome: string; cref?: string; especialidades?: string[]; preco_hora?: number; bio?: string }): string {
  const id = 'p-novo';
  useDemoStore.getState().run((db) => {
    db.personals = [...db.personals.filter((p) => p.id !== id), {
      id, profile_id: profileId, nome: d.nome, avatar_url: '', cref: d.cref ?? '', especialidades: d.especialidades ?? [], preco_hora: d.preco_hora ?? 100, preco_pessoa_extra: 0,
      bio: d.bio ?? '', galeria_urls: [], disponivel: false, mensagem_disponibilidade: '', latitude: -23.5614, longitude: -46.6559, bairro: 'São Paulo',
      sinal_verde_ativo: false, sinal_verde_local: null, sinal_verde_ate: null, rating: 0, total_avaliacoes: 0, cref_validado: false,
    }];
  });
  return id;
}

const assinatura = (db: DemoDB) =>
  [db.ags.map((a) => a.status), db.cotas.map((c) => `${c.status}${c.liberada_em ? 'L' : ''}`), db.pags.map((g) => g.status), db.reembs.map((r) => r.status)].join('|');

let rotinaLigada = false;
/** No servidor, a rotina roda a cada minuto (pg_cron); na prévia, a cada 3 segundos. */
export function ligarRotinaDemo() {
  if (rotinaLigada) return;
  rotinaLigada = true;
  const rodar = () => {
    const { db } = useDemoStore.getState();
    const antes = assinatura(db);
    rotina(db);
    if (assinatura(db) !== antes) useDemoStore.setState((s) => ({ versao: s.versao + 1 }));
  };
  rodar(); // já abre com as liberações em dia, como no servidor
  setInterval(rodar, 3000);
}
