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
  /** data do aceite da versão atual do contrato (null = precisa aceitar) */
  contratoAceitoEm?: string | null;
  /** já aceitou uma versão anterior: a tela de aceite mostra o que mudou */
  contratoDesatualizado?: boolean;
}

export interface PersonalResumo {
  id: string;
  profile_id: string;
  nome: string;
  avatar_url: string;
  cref: string;
  especialidades: string[];
  /** Sessão de 1 hora para 1 pessoa. */
  preco_hora: number;
  /** Acréscimo por pessoa a mais no mesmo treino (até 4 pessoas). */
  preco_pessoa_extra: number;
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
  treinos_concluidos?: number;
  /** Só no perfil do próprio personal. */
  cref_validado?: boolean;
  no_catalogo?: boolean;
  suspenso_ate?: string | null;
}

export type AgendamentoStatus =
  | 'pendente_pagamento' // reserva feita, aguardando o primeiro Pix (30 min)
  | 'aguardando_grupo' // organizador pagou a parte dele; convidados pagando as suas
  | 'confirmado' // tudo pago; dinheiro guardado
  | 'em_andamento' // o personal digitou o código de início
  | 'concluido' // finalizado; liberação em 24/48 h ou na confirmação de quem pagou
  | 'nao_compareceu' // o aluno faltou (registrado pelo personal no local)
  | 'cancelado_aluno'
  | 'cancelado_personal'
  | 'expirado' // sem pagamento a tempo ou grupo que não fechou
  | 'nao_realizado'; // ninguém iniciou o treino: tudo devolvido

export type LocalTipo = 'academia' | 'parque' | 'domicilio' | 'online';
export type Papel = 'organizador' | 'convidado' | 'personal';
export type ModoPagamento = 'organizador' | 'individual';
export type StatusCota = 'aberta' | 'reservada' | 'paga' | 'cancelada' | 'reembolsada';
export type Finalidade = 'reserva' | 'minha_cota' | 'cobrir' | 'reduzir';
export type StatusContestacao = 'aberta' | 'procedente' | 'improcedente' | 'rejeitada_auto';
export type MotivoContestacao = 'nao_aconteceu' | 'incompleto' | 'conduta' | 'cobranca' | 'outro';

/** Resumo de um treino do ponto de vista de quem está vendo (função meus_agendamentos). */
export interface Agendamento {
  id: string;
  aluno_id: string;
  personal_id: string;
  personal_profile_id: string;
  aluno_nome: string;
  personal_nome: string;
  personal_avatar: string;
  inicio: string;
  fim: string;
  /** Valor total do treino (todas as pessoas). */
  valor: number;
  participantes: number;
  status: AgendamentoStatus;
  local_tipo: LocalTipo;
  local_nome: string;
  ponto_latitude: number;
  ponto_longitude: number;
  /** Em casa, o endereço exato só aparece depois do pagamento. */
  endereco_liberado: boolean;
  checkin_aluno_em?: string | null;
  checkin_personal_em?: string | null;
  iniciado_em?: string | null;
  finalizado_em?: string | null;
  expira_em?: string | null;
  modo_pagamento: ModoPagamento;
  grupo_ate?: string | null;
  /** Só o organizador recebe o código do convite. */
  convite_token?: string | null;
  papel: Papel;
  vagas_pagas: number;
  valor_por_pessoa: number;
  /** O que eu paguei (ou estou pagando) neste treino. */
  meu_valor: number;
  meu_reembolso: number;
  minha_parte?: StatusCota | null;
  /** Para o personal: 85% do que foi pago e retido. */
  repasse: number;
  liberar_em?: string | null;
  liberado: boolean;
  confirmado: boolean;
  contestacao?: StatusContestacao | null;
  avaliado: boolean;
  motivo_cancelamento?: string | null;
  nomes: string[];
}

export interface VagaGrupo {
  numero: number;
  status: StatusCota;
  valor: number;
  nome: string | null;
  sou_eu: boolean;
  organizador: boolean;
  reservada_ate: string | null;
}

export interface PagamentoResumo {
  id: string;
  finalidade: Finalidade;
  valor: number;
  valor_credito: number;
  valor_pix: number;
  status: 'pendente' | 'pago';
  pago_em: string | null;
  expira_em: string;
}

export interface ReembolsoResumo {
  id: string;
  valor: number;
  valor_credito: number;
  status: 'pendente' | 'processando' | 'concluido' | 'falhou';
  motivo: string;
  criado_em: string;
  concluido_em: string | null;
}

export interface ParqParticipante {
  nome: string;
  respondido: boolean;
  alguma_sim: boolean;
  liberacao_medica: boolean;
  observacoes: string | null;
  valido_ate: string | null;
}

/** Tudo o que a tela de detalhe precisa além do resumo (função detalhe_agendamento). */
export interface DetalheAgendamento {
  papel: Papel;
  vagas: VagaGrupo[];
  valor_cobrir: number | null;
  valor_reduzir: number | null;
  pagando_agora: number;
  meus_pagamentos: PagamentoResumo[];
  meus_reembolsos: ReembolsoResumo[];
  credito: number;
  minha_contestacao: { motivo: MotivoContestacao; status: StatusContestacao; criado_em: string; resposta: string | null; congela: boolean } | null;
  contestacoes_abertas: number;
  liberacao: { liberar_em: string | null; liberado: boolean; confirmado: boolean; congelado: boolean; valor: number } | null;
  codigo: { bloqueado_ate: string | null; restantes: number } | null;
  parq: ParqParticipante[] | null;
  pct_cancelamento: number | null;
}

export interface Cobranca {
  pagamentoId: string;
  agendamentoId: string;
  finalidade: Finalidade;
  valor: number;
  valorCredito: number;
  valorPix: number;
  /** Quitado na hora (crédito cobriu tudo, ou já estava pago). */
  pago: boolean;
  codigoPix?: string | null;
  qrCodeBase64?: string | null;
  expiraEm?: string | null;
}

export type StatusPagamento = 'pendente' | 'pago' | 'expirado' | 'cancelado';

export interface Convite {
  agendamento_id: string;
  codigo: string;
  status: AgendamentoStatus;
  inicio: string;
  fim: string;
  local_tipo: LocalTipo;
  local_nome: string;
  organizador: string;
  sou_organizador: boolean;
  sou_personal: boolean;
  personal: { id: string; nome: string; avatar_url: string; rating: number; total_avaliacoes: number };
  participantes: number;
  vagas_abertas: number;
  valor_por_pessoa: number;
  valor_total: number;
  grupo_ate: string | null;
  minha_cota: { id: string; status: StatusCota; valor: number; reservada_ate: string | null } | null;
  aberto: boolean;
}

export interface EntradaGrupo {
  agendamento_id: string;
  cota_id: string;
  status: StatusCota;
  valor: number;
  reservada_ate: string | null;
}

export interface InicioTreino {
  ok: boolean;
  restantes?: number;
  bloqueado_ate?: string | null;
  iniciado_em?: string | null;
}

export interface ResultadoContestacao {
  id: string;
  status: StatusContestacao;
  congela: boolean;
  mensagem?: string;
}

export type TipoLancamento = 'treino' | 'cancelamento' | 'ausencia_aluno' | 'saque' | 'saque_devolvido' | 'ajuste';
export type ChavePixTipo = 'cpf' | 'email' | 'telefone' | 'aleatoria';

export interface Carteira {
  disponivel: number;
  em_garantia: number;
  a_liberar: number;
  em_analise: number;
  proxima_liberacao: string | null;
  recebido_mes: number;
  treinos_mes: number;
  liberacao_horas: number;
  a_receber: { agendamento_id: string; inicio: string; status: AgendamentoStatus; aluno_nome: string; valor: number; liberar_em: string | null; em_analise: boolean }[];
  lancamentos: { id: string; tipo: TipoLancamento; valor: number; bruto: number | null; taxa: number | null; agendamento_id: string | null; descricao: string | null; criado_em: string }[];
  saques: { id: string; valor: number; status: 'solicitado' | 'pago' | 'recusado'; chave_pix_mascarada: string | null; solicitado_em: string; processado_em: string | null }[];
  recebimento: { titular: string; cpf: string; chave_tipo: ChavePixTipo; chave: string } | null;
}

export interface Creditos {
  saldo: number;
  itens: { valor: number; saldo: number; motivo: string; expira_em: string; criado_em: string }[];
}

export interface Parq {
  respondido: boolean;
  valido: boolean;
  respostas?: boolean[];
  alguma_sim?: boolean;
  liberacao_medica?: boolean;
  observacoes?: string | null;
  valido_ate?: string | null;
  atualizado_em?: string | null;
}

export interface Bloqueado {
  usuario_id: string;
  nome: string;
  avatar_url: string;
  criado_em: string;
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
