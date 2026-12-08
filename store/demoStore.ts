import { create } from 'zustand';
import type { Agendamento, Avaliacao, Mensagem, PersonalResumo, AppUser } from '@/types';
import { MOCK_PERSONALS, SP_CENTRO } from '@/lib/mockPersonals';

export const DEMO_ALUNO: AppUser = {
  id: 'demo-aluno', role: 'aluno', nome: 'Lucas Almeida', email: 'lucas.almeida@personalprime.com.br',
  telefone: '(11) 98888-7777', avatar_url: 'https://i.pravatar.cc/300?img=33',
  nome_emergencia: 'Marina Almeida', telefone_emergencia: '(11) 97777-6666', telefoneVerificado: true, contratoAceitoEm: '2026-11-01T12:00:00.000Z',
};
export const DEMO_PERSONAL: AppUser = {
  id: 'u-p1', role: 'personal', nome: 'Rafael Mendes', email: 'rafael.mendes@personalprime.com.br',
  telefone: '(11) 99999-1111', avatar_url: 'https://i.pravatar.cc/400?img=12',
  nome_emergencia: 'Carla Mendes', telefone_emergencia: '(11) 96666-5555', personalId: 'p1', telefoneVerificado: true, contratoAceitoEm: '2026-11-01T12:00:00.000Z',
};

const H = 3_600_000;
const at = (dayOffset: number, hour: number) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, hour, 0, 0, 0).toISOString();
};
const addH = (iso: string) => new Date(new Date(iso).getTime() + H).toISOString();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

function seed(): { agendamentos: Agendamento[]; avaliacoes: Avaliacao[]; mensagens: Record<string, Mensagem[]> } {
  const mk = (id: string, p: PersonalResumo, ini: string, status: Agendamento['status'], extra: Partial<Agendamento> = {}): Agendamento => ({
    id, aluno_id: DEMO_ALUNO.id, personal_id: p.id, aluno_nome: DEMO_ALUNO.nome,
    personal_nome: p.nome, personal_avatar: p.avatar_url, inicio: ini, fim: addH(ini),
    valor: p.preco_hora, participantes: 1, status, local_tipo: 'academia',
    local_nome: p.sinal_verde_local ?? `Academia — ${p.bairro}`,
    ponto_latitude: p.latitude, ponto_longitude: p.longitude, avaliado: false, ...extra,
  });
  const [p1, p2, , p4] = MOCK_PERSONALS;
  const a1 = mk('a1', p1, at(1, 7), 'confirmado');
  const a2 = mk('a2', p2, at(-3, 17), 'concluido', { local_tipo: 'parque', local_nome: 'Parque Ibirapuera', checkin_aluno_em: at(-3, 17), checkin_personal_em: at(-3, 17) });
  const a3 = mk('a3', p4, at(-8, 6), 'concluido', { local_tipo: 'parque', local_nome: 'Parque Villa-Lobos', avaliado: true });
  const a4 = mk('a4', p1, at(0, 18), 'confirmado', { participantes: 2, valor: 150 });
  // histórico de outros alunos do Rafael (alimenta o painel do personal)
  const outros = ['Ana Beatriz', 'Pedro H.', 'Marcos V.', 'Júlia R.'];
  const hist = [-2, -4, -6, -9, -11, -13, -16, -19, -23, -26].map((d, i) =>
    mk(`h${i}`, p1, at(d, 7 + (i % 4) * 3), 'concluido', { aluno_id: `x${i % 4}`, aluno_nome: outros[i % 4], avaliado: true }));
  const avaliacoes: Avaliacao[] = [
    { id: 'r1', aluno_id: 'x1', aluno_nome: 'Ana Beatriz', personal_id: 'p1', agendamento_id: 'x', nota: 5, comentario: 'Treino excelente, muito atencioso com a técnica!', created_at: at(-12, 9) },
    { id: 'r2', aluno_id: 'x2', aluno_nome: 'Pedro H.', personal_id: 'p1', agendamento_id: 'y', nota: 5, comentario: 'Mudou minha forma de treinar. Recomendo.', created_at: at(-20, 9) },
    { id: 'r3', aluno_id: 'x3', aluno_nome: 'Marcos V.', personal_id: 'p1', agendamento_id: 'z', nota: 4, comentario: 'Ótimo profissional, pontual.', created_at: at(-30, 9) },
    { id: 'r4', aluno_id: 'x4', aluno_nome: 'Fernanda L.', personal_id: 'p2', agendamento_id: 'w', nota: 5, comentario: 'Aula de yoga super acolhedora', created_at: at(-9, 9) },
    { id: 'r5', aluno_id: DEMO_ALUNO.id, aluno_nome: DEMO_ALUNO.nome, personal_id: 'p4', agendamento_id: 'a3', nota: 5, comentario: 'Corrida incrível!', created_at: at(-7, 9) },
  ];
  const mensagens: Record<string, Mensagem[]> = {
    a1: [
      { id: 'm1', agendamento_id: 'a1', autor_id: 'u-p1', texto: 'Fala, Lucas! Amanhã às 7h vamos de peito e tríceps. Traga uma toalha', criado_em: at(0, 8) },
    ],
  };
  return { agendamentos: [a1, a2, a3, a4, ...hist], avaliacoes, mensagens };
}

interface DemoState {
  personals: PersonalResumo[];
  agendamentos: Agendamento[];
  avaliacoes: Avaliacao[];
  mensagens: Record<string, Mensagem[]>;
  sosEventos: { id: string; agendamento_id: string; latitude: number; longitude: number; criado_em: string }[];
  denuncias: { id: string; agendamento_id: string; motivo: string; descricao: string }[];
  compartilhamentos: { token: string; agendamento_id: string; expira_em: string }[];
  posicaoPersonal: Record<string, { latitude: number; longitude: number }>;
  favoritos: string[];
  patch: (fn: (s: DemoState) => Partial<DemoState>) => void;
  novoId: () => string;
  reset: () => void;
}

export const useDemoStore = create<DemoState>((set, get) => ({
  personals: MOCK_PERSONALS.map((p) => ({ ...p })),
  ...seed(),
  sosEventos: [],
  denuncias: [],
  compartilhamentos: [],
  posicaoPersonal: {},
  favoritos: ['p2'],
  patch: (fn) => set(fn(get())),
  novoId: uid,
  reset: () =>
    set({ personals: MOCK_PERSONALS.map((p) => ({ ...p })), ...seed(), sosEventos: [], denuncias: [], compartilhamentos: [], posicaoPersonal: {}, favoritos: ['p2'] }),
}));

export const DEMO_CENTRO = SP_CENTRO;
