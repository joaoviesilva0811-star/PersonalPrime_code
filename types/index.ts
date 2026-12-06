export type Role = 'aluno' | 'personal';

export interface AppUser {
  id: string;
  role: Role;
  nome: string;
  email: string;
  telefone: string;
  avatar_url?: string | null;
  nome_emergencia?: string | null;
  telefone_emergencia?: string | null;
  /** id em personal_trainers (somente role === 'personal') */
  personalId?: string | null;
  telefoneVerificado?: boolean;
  /** data do aceite do contrato do perfil (null = ainda não aceitou) */
  contratoAceitoEm?: string | null;
}

export interface PersonalResumo {
  id: string;
  profile_id: string;
  nome: string;
  avatar_url: string;
  cref: string;
  especialidades: string[];
  preco_hora: number;
  bio: string;
  galeria_urls: string[];
  disponivel: boolean;
  mensagem_disponibilidade: string;
  latitude: number;
  longitude: number;
  bairro: string;
  sinal_verde_ativo: boolean;
  sinal_verde_local?: string | null;
  sinal_verde_ate?: string | null;
  rating: number;
  total_avaliacoes: number;
  /** Só no perfil do próprio personal. */
  cref_validado?: boolean;
  no_catalogo?: boolean;
}

export type AgendamentoStatus =
  | 'pendente_pagamento'
  | 'confirmado'
  | 'em_andamento'
  | 'concluido'
  | 'cancelado_aluno'
  | 'cancelado_personal';

export type LocalTipo = 'academia' | 'parque' | 'domicilio' | 'online';

export interface Agendamento {
  id: string;
  aluno_id: string;
  personal_id: string;
  aluno_nome: string;
  personal_nome: string;
  personal_avatar: string;
  inicio: string;
  fim: string;
  valor: number;
  participantes: number;
  status: AgendamentoStatus;
  local_tipo: LocalTipo;
  local_nome: string;
  ponto_latitude: number;
  ponto_longitude: number;
  checkin_aluno_em?: string | null;
  checkin_personal_em?: string | null;
  avaliado: boolean;
  reembolso?: number | null;
  expira_em?: string | null;
}

export interface Avaliacao {
  id: string;
  aluno_id?: string;
  aluno_nome: string;
  personal_id: string;
  agendamento_id: string;
  nota: number;
  comentario: string;
  created_at: string;
}

export interface Mensagem {
  id: string;
  agendamento_id: string;
  autor_id: string;
  texto: string;
  criado_em: string;
}

export interface Cobranca {
  codigoPix: string;
  qrCodeBase64?: string;
  expiraEm: string;
}

export interface Filtros {
  busca: string;
  especialidade: string | null;
  precoMax: number;
  distanciaMaxKm: number;
  notaMin: number;
  apenasDisponiveis: boolean;
  ordem: 'distancia' | 'preco' | 'avaliacao';
}

export interface LatLng {
  latitude: number;
  longitude: number;
}
