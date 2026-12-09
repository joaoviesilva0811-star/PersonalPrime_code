import type { PersonalResumo } from '@/types';

/** Região base: Av. Paulista / Jardins, São Paulo-SP. */
export const SP_CENTRO = { latitude: -23.5614, longitude: -46.6559 };

const g = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

export const MOCK_PERSONALS: PersonalResumo[] = [
  {
    id: 'p1', profile_id: 'u-p1', nome: 'Rafael Mendes', avatar_url: 'https://i.pravatar.cc/400?img=12',
    cref: '012345-G/SP', especialidades: ['Musculação', 'Hipertrofia'], preco_hora: 150, preco_pessoa_extra: 75, treinos_concluidos: 312,
    bio: 'Especialista em hipertrofia e força há 9 anos. Treinos objetivos, progressão de carga acompanhada e foco em técnica para você evoluir sem lesões.',
    galeria_urls: [g('photo-1534438327276-14e5300c3a48'), g('photo-1571019613454-1cb2f99b2d8b'), g('photo-1517836357463-d25dfeac3438')],
    disponivel: true, mensagem_disponibilidade: 'Aceito alunos agora!', latitude: -23.5632, longitude: -46.6542,
    bairro: 'Bela Vista', sinal_verde_ativo: true, sinal_verde_local: 'Smart Fit — Av. Paulista', rating: 4.9, total_avaliacoes: 87,
  },
  {
    id: 'p2', profile_id: 'u-p2', nome: 'Juliana Prado', avatar_url: 'https://i.pravatar.cc/400?img=47',
    cref: '045678-G/SP', especialidades: ['Yoga', 'Pilates'], preco_hora: 120, preco_pessoa_extra: 60, treinos_concluidos: 158,
    bio: 'Yoga e respiração para corpo e mente. Aulas leves e acolhedoras no parque, em casa ou online — para todos os níveis.',
    galeria_urls: [g('photo-1544367567-0f2fcb009e0b'), g('photo-1506126613408-eca07ce68773')],
    disponivel: true, mensagem_disponibilidade: 'Horários livres à tarde', latitude: -23.5874, longitude: -46.6576,
    bairro: 'Parque Ibirapuera', sinal_verde_ativo: false, rating: 4.8, total_avaliacoes: 54,
  },
  {
    id: 'p3', profile_id: 'u-p3', nome: 'Thiago Cardoso', avatar_url: 'https://i.pravatar.cc/400?img=15',
    cref: '078910-G/SP', especialidades: ['Funcional', 'HIIT'], preco_hora: 110, preco_pessoa_extra: 55, treinos_concluidos: 74,
    bio: 'Treino funcional intenso e divertido, ao ar livre ou em academia. Queima de gordura, condicionamento e muita energia.',
    galeria_urls: [g('photo-1599058917212-d750089bc07e'), g('photo-1517963879433-6ad2b056d712')],
    disponivel: false, mensagem_disponibilidade: 'Agenda cheia hoje', latitude: -23.5505, longitude: -46.6333,
    bairro: 'Sé', sinal_verde_ativo: false, rating: 4.5, total_avaliacoes: 31,
  },
  {
    id: 'p4', profile_id: 'u-p4', nome: 'Camila Rocha', avatar_url: 'https://i.pravatar.cc/400?img=32',
    cref: '091122-G/SP', especialidades: ['Corrida', 'Emagrecimento'], preco_hora: 90, preco_pessoa_extra: 45, treinos_concluidos: 121,
    bio: 'Assessoria de corrida para iniciantes e maratonistas. Treinos no Ibirapuera, Villa-Lobos e esteira.',
    galeria_urls: [g('photo-1552674605-db6ffd4facb5'), g('photo-1571008887538-b36bb32f4571')],
    disponivel: true, mensagem_disponibilidade: 'Corrida amanhã cedo', latitude: -23.5466, longitude: -46.7283,
    bairro: 'Villa-Lobos', sinal_verde_ativo: true, sinal_verde_local: 'Parque Villa-Lobos', rating: 4.7, total_avaliacoes: 42,
  },
  {
    id: 'p5', profile_id: 'u-p5', nome: 'Dr. Bruno Farias', avatar_url: 'https://i.pravatar.cc/400?img=68',
    cref: '033344-G/SP', especialidades: ['Nutrição esportiva', 'Musculação'], preco_hora: 200, preco_pessoa_extra: 100, treinos_concluidos: 39,
    bio: 'Personal e nutricionista esportivo. Plano integrado de treino + alimentação para performance e saúde.',
    galeria_urls: [g('photo-1490645935967-10de6ba17061'), g('photo-1534438327276-14e5300c3a48')],
    disponivel: true, mensagem_disponibilidade: 'Avaliação gratuita na 1ª aula', latitude: -23.5989, longitude: -46.6750,
    bairro: 'Vila Olímpia', sinal_verde_ativo: false, rating: 4.1, total_avaliacoes: 18,
  },
];

export const ESPECIALIDADES = [
  'Musculação', 'Hipertrofia', 'Funcional', 'HIIT', 'Yoga', 'Pilates',
  'Corrida', 'Emagrecimento', 'Nutrição esportiva', 'Boxe', 'Crossfit',
];

export const MOTIVOS_DENUNCIA = [
  'Comportamento inadequado',
  'Assédio ou desrespeito',
  'Não compareceu / atrasou muito',
  'Local inseguro',
  'Cobrança indevida',
  'Outro',
];
