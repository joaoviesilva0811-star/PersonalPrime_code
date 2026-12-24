/**
 * Camada de dados única. Em produção fala com o Supabase (funções do banco, com RLS);
 * na prévia offline (EXPO_PUBLIC_PREVIEW=1) usa o simulador lib/demoEngine, que segue as mesmas regras.
 * As telas nunca falam direto com o Supabase.
 */
import type {
  Agendamento, AgendamentoStatus, AppUser, Avaliacao, Bloqueado, Carteira, ChavePixTipo, Cobranca, Convite, Creditos,
  DetalheAgendamento, EntradaGrupo, Finalidade, InicioTreino, LatLng, LocalTipo, Mensagem, ModoPagamento, MotivoContestacao,
  Parq, PersonalResumo, ResultadoContestacao, StatusPagamento,
} from '@/types';
import { hasBackend, linkAcompanhamento, sb } from '@/lib/backend';
import { useAuth } from '@/store/authStore';
import { ligarRotinaDemo, useDemoStore } from '@/store/demoStore';
import * as E from '@/lib/demoEngine';
import { expiracaoCompartilhamento, filtroChat, mesmoDia, type Intervalo } from '@/lib/rules';

// ───────────────────────── utilidades ─────────────────────────
const me = (): AppUser => {
  const u = useAuth.getState().user;
  if (!u) throw new Error('Sua sessão expirou. Entre novamente.');
  return u;
};
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const num = (v: unknown) => (v == null || v === '' ? 0 : Number(v));
const numOuNull = (v: unknown) => (v == null || v === '' ? null : Number(v));

/** A conta logada na prévia também existe no banco simulado. */
function sincronizar(db: E.DemoDB, u: AppUser) {
  const atual = db.perfis[u.id];
  db.perfis[u.id] = { id: u.id, nome: u.nome, avatar_url: u.avatar_url ?? '', role: u.role, telefoneVerificado: !!u.telefoneVerificado };
  return atual;
}
/** Lê o banco da prévia (sem avisar as telas). */
function ler<T>(fn: (db: E.DemoDB, uid: string) => T): T {
  ligarRotinaDemo();
  const u = me();
  const { db } = useDemoStore.getState();
  sincronizar(db, u);
  return fn(db, u.id);
}
/** Muda o banco da prévia e avisa as telas que estão ouvindo. */
function mudar<T>(fn: (db: E.DemoDB, uid: string) => T): T {
  ligarRotinaDemo();
  const u = me();
  return useDemoStore.getState().run((db) => { sincronizar(db, u); return fn(db, u.id); });
}
/** Ação feita por outra pessoa na prévia (o personal digita o código, o convidado paga...). */
function depois(ms: number, fn: (db: E.DemoDB) => void) {
  setTimeout(() => { try { useDemoStore.getState().run(fn); } catch { /* a situação mudou: ignora */ } }, ms);
}

type ErroBanco = { message?: string; code?: string; details?: string } | null;
/** Mensagens das funções do banco (raise exception) já vêm em português e vão direto para a tela. */
function erro(e: ErroBanco, padrao = 'Algo deu errado. Tente novamente.'): never {
  const m = e?.message ?? '';
  if (/failed to fetch|network|fetch failed|timeout/i.test(m)) throw new Error('Sem conexão. Verifique a internet e tente de novo.');
  if (/jwt|not authenticated|não autenticado/i.test(m)) throw new Error('Sua sessão expirou. Entre novamente.');
  if (e?.code === 'P0001' && m) throw new Error(m);
  throw new Error(padrao);
}
async function rpc<T>(fn: string, args?: Record<string, unknown>, padrao?: string): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) erro(error, padrao);
  return data as T;
}
/** Erro de Edge Function: o corpo traz { erro } em português. */
async function erroFuncao(error: unknown, padrao: string): Promise<never> {
  const ctx = (error as { context?: Response })?.context;
  try {
    const corpo = ctx && typeof ctx.json === 'function' ? await ctx.json() : null;
    const m = corpo?.erro ?? corpo?.error;
    if (typeof m === 'string' && m) throw new Error(m);
  } catch (e) {
    if (e instanceof Error && e.message && e.message !== padrao && !/json|unexpected/i.test(e.message)) throw e;
  }
  throw new Error(padrao);
}

// ───────────────────────── normalização ─────────────────────────
function normPersonal(p: any): PersonalResumo {
  return {
    ...p, preco_hora: num(p.preco_hora), preco_pessoa_extra: num(p.preco_pessoa_extra), latitude: num(p.latitude), longitude: num(p.longitude),
    rating: num(p.rating), total_avaliacoes: num(p.total_avaliacoes), treinos_concluidos: num(p.treinos_concluidos),
    galeria_urls: p.galeria_urls ?? [], especialidades: p.especialidades ?? [], bio: p.bio ?? '', mensagem_disponibilidade: p.mensagem_disponibilidade ?? '',
  };
}
function normAg(r: any): Agendamento {
  return {
    ...r,
    valor: num(r.valor), participantes: num(r.participantes) || 1, ponto_latitude: num(r.ponto_latitude), ponto_longitude: num(r.ponto_longitude),
    vagas_pagas: num(r.vagas_pagas), valor_por_pessoa: num(r.valor_por_pessoa), meu_valor: num(r.meu_valor), meu_reembolso: num(r.meu_reembolso),
    repasse: num(r.repasse), local_tipo: r.local_tipo ?? 'academia', local_nome: r.local_nome ?? '', nomes: r.nomes ?? [],
    endereco_liberado: !!r.endereco_liberado, liberado: !!r.liberado, confirmado: !!r.confirmado, avaliado: !!r.avaliado,
    personal_avatar: r.personal_avatar ?? '', modo_pagamento: r.modo_pagamento ?? 'organizador', papel: r.papel ?? 'organizador',
  };
}
function normDetalhe(d: any): DetalheAgendamento {
  return {
    ...d,
    vagas: (d.vagas ?? []).map((v: any) => ({ ...v, valor: num(v.valor) })),
    valor_cobrir: numOuNull(d.valor_cobrir), valor_reduzir: numOuNull(d.valor_reduzir), pagando_agora: num(d.pagando_agora),
    meus_pagamentos: (d.meus_pagamentos ?? []).map((g: any) => ({ ...g, valor: num(g.valor), valor_credito: num(g.valor_credito), valor_pix: num(g.valor_pix) })),
    meus_reembolsos: (d.meus_reembolsos ?? []).map((r: any) => ({ ...r, valor: num(r.valor), valor_credito: num(r.valor_credito) })),
    credito: num(d.credito), contestacoes_abertas: num(d.contestacoes_abertas),
    liberacao: d.liberacao ? { ...d.liberacao, valor: num(d.liberacao.valor) } : null,
    codigo: d.codigo ? { bloqueado_ate: d.codigo.bloqueado_ate ?? null, restantes: num(d.codigo.restantes) } : null,
    parq: d.parq ?? null, pct_cancelamento: numOuNull(d.pct_cancelamento),
  };
}
function normCarteira(c: any): Carteira {
  return {
    ...c,
    disponivel: num(c.disponivel), em_garantia: num(c.em_garantia), a_liberar: num(c.a_liberar), em_analise: num(c.em_analise),
    recebido_mes: num(c.recebido_mes), treinos_mes: num(c.treinos_mes), liberacao_horas: num(c.liberacao_horas) || 24,
    a_receber: (c.a_receber ?? []).map((x: any) => ({ ...x, valor: num(x.valor) })),
    lancamentos: (c.lancamentos ?? []).map((l: any) => ({ ...l, valor: num(l.valor), bruto: numOuNull(l.bruto), taxa: numOuNull(l.taxa) })),
    saques: (c.saques ?? []).map((s: any) => ({ ...s, valor: num(s.valor) })),
    recebimento: c.recebimento ?? null,
  };
}
const cobrancaDe = (j: any): Cobranca => ({
  pagamentoId: j.pagamento_id, agendamentoId: j.agendamento_id, finalidade: j.finalidade, valor: num(j.valor),
  valorCredito: num(j.valor_credito), valorPix: num(j.valor_pix), pago: !!j.pago,
  codigoPix: j.codigo_pix ?? null, qrCodeBase64: j.qr_code_base64 ?? null, expiraEm: j.expira_em ?? null,
});
const convidadoDe = (c: any): Convite => ({
  ...c, valor_por_pessoa: num(c.valor_por_pessoa), valor_total: num(c.valor_total), vagas_abertas: num(c.vagas_abertas), participantes: num(c.participantes),
  personal: { ...c.personal, rating: num(c.personal?.rating), total_avaliacoes: num(c.personal?.total_avaliacoes) },
  minha_cota: c.minha_cota ? { ...c.minha_cota, valor: num(c.minha_cota.valor) } : null,
});

// ───────────────────────── tipos de entrada ─────────────────────────
export interface NovoAgendamento {
  personal: PersonalResumo;
  inicio: Date;
  participantes: number;
  local_tipo: LocalTipo;
  local_nome: string;
  ponto: LatLng;
  modo: ModoPagamento;
}

export interface DashboardMetrics {
  carteira: Carteira;
  treinosPorSemana: number[]; // 4 semanas (mais antiga → atual)
  rating: number;
  totalAvaliacoes: number;
  hoje: Agendamento[];
  proximos: Agendamento[];
  contestacoesAbertas: number;
}

export interface Denuncia {
  agendamentoId?: string | null;
  motivo: string;
  descricao?: string;
  bloquear?: boolean;
  denunciadoId?: string | null;
}

/** Contas fictícias da prévia que fazem o papel de "outra pessoa". */
const CONVIDADOS_PREVIA = ['tiago', 'x1', 'x2', 'x3'];

export const api = {
  // ───────────── privacidade (LGPD) ─────────────
  async exportarMeusDados(): Promise<string> {
    if (!hasBackend) {
      return JSON.stringify(ler((db, uid) => ({
        aviso: 'Prévia: dados em memória', exportado_em: new Date().toISOString(),
        agendamentos: E.meusAgendamentos(db, uid), creditos: E.meusCreditos(db, uid), parq: E.meuParq(db, uid),
      })), null, 2);
    }
    return JSON.stringify(await rpc('exportar_meus_dados', undefined, 'Não foi possível exportar agora.'), null, 2);
  },
  async excluirMinhaConta(): Promise<void> {
    if (!hasBackend) return;
    await rpc('excluir_minha_conta', undefined, 'Não foi possível excluir a conta agora.');
  },

  // ───────────── catálogo ─────────────
  async listPersonals(): Promise<PersonalResumo[]> {
    if (!hasBackend) {
      await wait();
      const agora = Date.now();
      const quem = useAuth.getState().user?.id ?? '';
      const { db } = useDemoStore.getState();
      return db.personals
        .filter((p) => p.cref_validado !== false && !(p.suspenso_ate && new Date(p.suspenso_ate).getTime() > agora) && !E.bloqueadoEntre(db, quem, p.profile_id))
        .map((p) => ({ ...p, treinos_concluidos: E.treinosConcluidos(db, p.id) }));
    }
    const { data, error } = await sb().rpc('personais_publicos').select('*').limit(300);
    if (error) erro(error, 'Não foi possível carregar os personais.');
    return (data ?? []).map(normPersonal);
  },

  async getPersonal(id: string): Promise<PersonalResumo | null> {
    return (await api.listPersonals()).find((p) => p.id === id) ?? null;
  },

  async listAvaliacoes(personalId: string): Promise<Avaliacao[]> {
    if (!hasBackend) {
      return useDemoStore.getState().db.avaliacoes.filter((a) => a.personal_id === personalId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    const { data, error } = await sb().rpc('avaliacoes_do_personal', { p_personal: personalId }).select('*').order('created_at', { ascending: false });
    if (error) erro(error, 'Não foi possível carregar as avaliações.');
    return (data ?? []) as Avaliacao[];
  },

  /** Intervalos já ocupados do personal em um dia (reservas em aberto contam por 30 min). */
  async ocupados(personalId: string, dia: Date): Promise<Intervalo[]> {
    const ini = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
    const fim = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
    if (!hasBackend) {
      return E.horariosOcupados(useDemoStore.getState().db, personalId, ini.getTime(), fim.getTime())
        .map((o) => ({ inicio: new Date(o.inicio), fim: new Date(o.fim) }));
    }
    const data = await rpc<{ inicio: string; fim: string }[]>('horarios_ocupados', { p_personal: personalId, p_de: ini.toISOString(), p_ate: fim.toISOString() });
    return (data ?? []).map((r) => ({ inicio: new Date(r.inicio), fim: new Date(r.fim) }));
  },

  // ───────────── favoritos ─────────────
  async listFavoritos(): Promise<string[]> {
    me();
    if (!hasBackend) { await wait(80); return [...useDemoStore.getState().db.favoritos]; }
    const data = await rpc<unknown[]>('meus_favoritos');
    return (data ?? []).map((x) => (typeof x === 'string' ? x : String((x as Record<string, unknown>).meus_favoritos ?? x)));
  },

  /** Marca ou desmarca; devolve true quando passou a ser favorito. */
  async alternarFavorito(personalId: string): Promise<boolean> {
    if (!hasBackend) {
      return mudar((db) => {
        const tem = db.favoritos.includes(personalId);
        db.favoritos = tem ? db.favoritos.filter((f) => f !== personalId) : [personalId, ...db.favoritos];
        return !tem;
      });
    }
    return Boolean(await rpc('alternar_favorito', { p_personal: personalId }));
  },

  // ───────────── reserva, convite e pagamento ─────────────
  async criarAgendamento(n: NovoAgendamento): Promise<Agendamento> {
    const u = me();
    if (!u.telefoneVerificado) throw new Error('Confirme seu telefone por SMS para agendar.');
    let id: string;
    if (!hasBackend) {
      await wait(400);
      id = mudar((db, uid) => E.criarAgendamento(db, uid, {
        personalId: n.personal.id, inicio: n.inicio.toISOString(), participantes: n.participantes, local_tipo: n.local_tipo,
        local_nome: n.local_nome, lat: n.ponto.latitude, lng: n.ponto.longitude, modo: n.modo,
      }));
    } else {
      id = await rpc<string>('criar_agendamento', {
        p_personal: n.personal.id, p_inicio: n.inicio.toISOString(), p_participantes: n.participantes, p_local_tipo: n.local_tipo,
        p_local_nome: n.local_nome, p_lat: n.ponto.latitude, p_lng: n.ponto.longitude, p_modo_pagamento: n.modo,
      }, 'Não foi possível reservar. Tente outro horário.');
    }
    const ag = await api.getAgendamento(id);
    if (!ag) throw new Error('Reserva criada, mas não foi possível abri-la. Veja em Meus treinos.');
    return ag;
  },

  async verConvite(codigo: string): Promise<Convite> {
    if (!hasBackend) { await wait(300); return ler((db, uid) => E.verConvite(db, uid, codigo)); }
    return convidadoDe(await rpc('ver_convite', { p_codigo: codigo }, 'Convite não encontrado. Confira o código.'));
  },

  async entrarNoGrupo(codigo: string): Promise<EntradaGrupo> {
    if (!hasBackend) { await wait(300); return mudar((db, uid) => E.entrarNoGrupo(db, uid, codigo)); }
    const r = await rpc<any>('entrar_no_grupo', { p_codigo: codigo }, 'Não foi possível entrar no grupo.');
    return { ...r, valor: num(r.valor) };
  },

  /**
   * Gera (ou reaproveita) o Pix do que falta pagar: a reserva, a minha parte do grupo,
   * cobrir as vagas em aberto ou reduzir o grupo. Créditos são usados antes do Pix.
   */
  async criarCobranca(agendamentoId: string, finalidade?: Finalidade): Promise<Cobranca> {
    if (!hasBackend) {
      await wait(450);
      const r = mudar((db, uid) => E.prepararPagamento(db, uid, agendamentoId, finalidade ?? null));
      return cobrancaDe(r);
    }
    const { data, error } = await sb().functions.invoke('criar-cobranca', { body: { agendamentoId, finalidade: finalidade ?? null } });
    if (error) return erroFuncao(error, 'Não foi possível gerar o Pix. Tente novamente.');
    return cobrancaDe(data);
  },

  async statusPagamento(pagamentoId: string): Promise<StatusPagamento | null> {
    if (!pagamentoId) return 'pago';
    if (!hasBackend) return ler((db, uid) => E.statusPagamento(db, uid, pagamentoId));
    const { data, error } = await sb().from('pagamentos').select('status').eq('id', pagamentoId).maybeSingle();
    if (error) return null;
    return (data?.status as StatusPagamento) ?? null;
  },

  /** Só na prévia: em produção quem confirma é o webhook do Pix. */
  async simularPagamento(pagamentoId: string): Promise<void> {
    if (hasBackend) return;
    await wait(600);
    mudar((db) => {
      const g = db.pags.find((x) => x.id === pagamentoId);
      E.confirmarPagamento(db, pagamentoId);
      const a = g && db.ags.find((x) => x.id === g.agendamento_id);
      if (a && g?.finalidade === 'reserva') {
        const p = db.personals.find((x) => x.id === a.personal_id);
        const lista = db.mensagens[a.id] ?? [];
        db.mensagens[a.id] = [...lista, {
          id: E.novoId(), agendamento_id: a.id, autor_id: p?.profile_id ?? 'x', criado_em: new Date().toISOString(),
          texto: a.status === 'aguardando_grupo' ? 'Recebi a sua reserva! Assim que a turma fechar, te mando o plano do treino.' : 'Pagamento confirmado! Qualquer dúvida é só chamar por aqui.',
        }];
      }
    });
  },

  /** Só na prévia: alguém entra pelo convite e paga a parte dele. */
  async simularConvidado(agendamentoId: string): Promise<string | null> {
    if (hasBackend) return null;
    await wait(500);
    return mudar((db, uid) => {
      const a = db.ags.find((x) => x.id === agendamentoId);
      if (!a?.convite_token) throw new Error('Este treino não tem convite.');
      const quem = CONVIDADOS_PREVIA.find((c) => c !== uid && !db.cotas.some((x) => x.agendamento_id === a.id && x.participante_id === c));
      if (!quem) throw new Error('Todos os convidados da prévia já entraram.');
      E.entrarNoGrupo(db, quem, a.convite_token);
      const pg = E.prepararPagamento(db, quem, a.id, 'minha_cota');
      if (!pg.pago) E.confirmarPagamento(db, pg.pagamento_id);
      return db.perfis[quem]?.nome.split(' ')[0] ?? 'Convidado';
    });
  },

  // ───────────── treinos ─────────────
  async getAgendamento(id: string): Promise<Agendamento | null> {
    if (!hasBackend) {
      return ler((db, uid) => { const a = db.ags.find((x) => x.id === id); return a ? E.projetar(db, a, uid) : null; });
    }
    const { data, error } = await sb().rpc('meus_agendamentos').select('*').eq('id', id).maybeSingle();
    if (error) erro(error, 'Não foi possível abrir o treino.');
    return data ? normAg(data) : null;
  },

  async listMeusAgendamentos(): Promise<Agendamento[]> {
    if (!hasBackend) return ler((db, uid) => E.meusAgendamentos(db, uid));
    const { data, error } = await sb().rpc('meus_agendamentos').select('*').order('inicio');
    if (error) erro(error, 'Não foi possível carregar seus treinos.');
    return (data ?? []).map(normAg);
  },

  async detalhe(id: string): Promise<DetalheAgendamento> {
    if (!hasBackend) return ler((db, uid) => E.detalheAgendamento(db, uid, id));
    return normDetalhe(await rpc('detalhe_agendamento', { p_agendamento: id }, 'Não foi possível abrir o treino.'));
  },

  /** Cancela a minha participação (ou o treino inteiro, se sou o organizador ou o personal). */
  async cancelar(a: Agendamento, motivo?: string): Promise<{ status: AgendamentoStatus; reembolso: number; pct: number }> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.cancelarAgendamento(db, uid, a.id, motivo ?? null)); }
    const r = await rpc<any>('cancelar_agendamento', { p_agendamento: a.id, p_motivo: motivo ?? null }, 'Não foi possível cancelar agora.');
    // O estorno do Pix sai em segundo plano; a rotina do servidor cobre se este aviso falhar.
    sb().functions.invoke('processar-reembolsos', { body: { agendamentoId: a.id } }).catch(() => undefined);
    return { status: r.status, reembolso: num(r.reembolso), pct: num(r.pct) };
  },

  /** Chegada no local (GPS a até 50 m). */
  async checkin(a: Agendamento, pos: LatLng | null): Promise<void> {
    if (!hasBackend) { await wait(300); mudar((db, uid) => E.fazerCheckin(db, uid, a.id, pos)); return; }
    await rpc('fazer_checkin', { p_agendamento: a.id, p_lat: pos?.latitude ?? null, p_lng: pos?.longitude ?? null }, 'Não foi possível registrar a chegada.');
  },

  /** O código de início aparece só para quem pagou, no local, a partir de 30 min antes. */
  async meuCodigo(a: Agendamento, pos: LatLng | null): Promise<string> {
    if (!hasBackend) {
      await wait(350);
      const codigo = mudar((db, uid) => E.meuCodigo(db, uid, a.id, pos));
      // prévia: o personal digita o código alguns segundos depois
      depois(7000, (db) => {
        const ag = db.ags.find((x) => x.id === a.id);
        const p = ag && db.personals.find((x) => x.id === ag.personal_id);
        if (ag && p && ag.status === 'confirmado') E.iniciarTreino(db, p.profile_id, ag.id, codigo, { latitude: ag.priv.latitude, longitude: ag.priv.longitude });
      });
      return codigo;
    }
    return rpc<string>('meu_codigo', { p_agendamento: a.id, p_lat: pos?.latitude ?? null, p_lng: pos?.longitude ?? null }, 'Não foi possível mostrar o código.');
  },

  /** O personal digita o código que o aluno mostra no local. */
  async iniciarTreino(a: Agendamento, codigo: string, pos: LatLng | null): Promise<InicioTreino> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.iniciarTreino(db, uid, a.id, codigo, pos)); }
    const r = await rpc<any>('iniciar_treino', { p_agendamento: a.id, p_codigo: codigo, p_lat: pos?.latitude ?? null, p_lng: pos?.longitude ?? null }, 'Não foi possível iniciar o treino.');
    return { ok: !!r.ok, restantes: numOuNull(r.restantes) ?? undefined, bloqueado_ate: r.bloqueado_ate ?? null, iniciado_em: r.iniciado_em ?? null };
  },

  async finalizar(a: Agendamento): Promise<{ liberar_em: string | null }> {
    if (!hasBackend) {
      await wait(350);
      const r = mudar((db, uid) => E.finalizarTreino(db, uid, a.id));
      // prévia: o aluno confirma e avalia pouco depois, e o valor cai no saldo
      depois(9000, (db) => {
        const ag = db.ags.find((x) => x.id === a.id);
        if (ag?.status === 'concluido' && ag.aluno_id !== E.ALUNO_DEMO) E.confirmarTreino(db, ag.aluno_id, ag.id, 5, 'Treino muito bem conduzido. Obrigado!');
      });
      return { liberar_em: r.liberar_em };
    }
    const r = await rpc<any>('finalizar_treino', { p_agendamento: a.id }, 'Não foi possível finalizar o treino.');
    return { liberar_em: r?.liberar_em ?? null };
  },

  /** Ausência da outra parte, registrada no local depois de 15 min de tolerância. */
  async registrarAusencia(a: Agendamento, pos: LatLng | null): Promise<{ status: AgendamentoStatus; reembolso: number; credito: number; liberar_em: string | null }> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.registrarAusencia(db, uid, a.id, pos)); }
    const r = await rpc<any>('registrar_ausencia', { p_agendamento: a.id, p_lat: pos?.latitude ?? null, p_lng: pos?.longitude ?? null }, 'Não foi possível registrar a ausência.');
    if (r.status === 'cancelado_personal') sb().functions.invoke('processar-reembolsos', { body: { agendamentoId: a.id } }).catch(() => undefined);
    return { status: r.status, reembolso: num(r.reembolso), credito: num(r.credito), liberar_em: r.liberar_em ?? null };
  },

  /** O aluno confirma que o treino aconteceu: libera o pagamento ao personal na hora. */
  async confirmarTreino(a: Agendamento, nota?: number | null, comentario?: string): Promise<{ liberadas: number }> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.confirmarTreino(db, uid, a.id, nota ?? null, comentario ?? null)); }
    const r = await rpc<any>('confirmar_treino', { p_agendamento: a.id, p_nota: nota ?? null, p_comentario: comentario?.trim() || null }, 'Não foi possível confirmar agora.');
    return { liberadas: num(r?.liberadas) };
  },

  async avaliar(a: Agendamento, nota: number, comentario: string): Promise<void> {
    if (!hasBackend) { await wait(300); mudar((db, uid) => E.avaliarTreino(db, uid, a.id, nota, comentario)); return; }
    await rpc('avaliar_treino', { p_agendamento: a.id, p_nota: nota, p_comentario: comentario.trim() || null }, 'Não foi possível enviar a avaliação.');
  },

  async contestar(a: Agendamento, motivo: MotivoContestacao, descricao: string): Promise<ResultadoContestacao> {
    if (!hasBackend) { await wait(450); return mudar((db, uid) => E.contestarTreino(db, uid, a.id, motivo, descricao)); }
    return rpc<ResultadoContestacao>('contestar_treino', { p_agendamento: a.id, p_motivo: motivo, p_descricao: descricao.trim() || null }, 'Não foi possível abrir a contestação.');
  },

  /** Avisa quando o treino muda (status, check-in, liberação...). */
  subscribeAgendamento(id: string, cb: (a: Agendamento) => void): () => void {
    if (!hasBackend) {
      return useDemoStore.subscribe((s, antes) => {
        if (s.versao === antes.versao) return;
        api.getAgendamento(id).then((a) => a && cb(a)).catch(() => undefined);
      });
    }
    const ch = sb().channel(`ag-${id}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'agendamentos', filter: `id=eq.${id}` },
      async () => { const a = await api.getAgendamento(id).catch(() => null); if (a) cb(a); }).subscribe();
    return () => { sb().removeChannel(ch); };
  },

  /** Avisa quando qualquer treino meu muda (listas e agenda). */
  subscribeMeusTreinos(cb: () => void): () => void {
    if (!hasBackend) return useDemoStore.subscribe((s, antes) => { if (s.versao !== antes.versao) cb(); });
    const ch = sb().channel(`meus-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agendamentos' }, () => cb()).subscribe();
    return () => { sb().removeChannel(ch); };
  },

  // ───────────── chat protegido ─────────────
  async listMensagens(agId: string): Promise<Mensagem[]> {
    if (!hasBackend) return [...(useDemoStore.getState().db.mensagens[agId] ?? [])];
    const { data, error } = await sb().from('mensagens').select('*').eq('agendamento_id', agId).order('criado_em');
    if (error) erro(error, 'Não foi possível carregar as mensagens.');
    return (data ?? []) as Mensagem[];
  },

  async enviarMensagem(agId: string, texto: string): Promise<void> {
    const u = me();
    const t = texto.trim();
    if (!t) return;
    const bloqueio = filtroChat(t);
    if (bloqueio) throw new Error(bloqueio);
    if (!hasBackend) {
      mudar((db, uid) => {
        const a = db.ags.find((x) => x.id === agId);
        if (!a || !E.podeConversar(db, a, uid)) throw new Error('O chat abre depois do pagamento.');
        db.mensagens[agId] = [...(db.mensagens[agId] ?? []), { id: E.novoId(), agendamento_id: agId, autor_id: uid, texto: t, criado_em: new Date().toISOString() }];
      });
      depois(1600, (db) => {
        const a = db.ags.find((x) => x.id === agId);
        if (!a) return;
        const pprof = db.personals.find((p) => p.id === a.personal_id)?.profile_id ?? 'x';
        const autor = u.id === pprof ? a.aluno_id : pprof;
        db.mensagens[agId] = [...(db.mensagens[agId] ?? []), { id: E.novoId(), agendamento_id: agId, autor_id: autor, texto: 'Combinado! Te vejo lá.', criado_em: new Date().toISOString() }];
      });
      return;
    }
    const { error } = await sb().from('mensagens').insert({ agendamento_id: agId, autor_id: u.id, texto: t });
    if (error) {
      if (error.code === '42501') throw new Error('O chat abre depois do pagamento.');
      erro(error, 'Não foi possível enviar a mensagem.');
    }
  },

  subscribeMensagens(agId: string, cb: (m: Mensagem[]) => void): () => void {
    if (!hasBackend) {
      return useDemoStore.subscribe((s, antes) => { if (s.versao !== antes.versao) cb([...(s.db.mensagens[agId] ?? [])]); });
    }
    const ch = sb().channel(`msg-${agId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens', filter: `agendamento_id=eq.${agId}` },
      async () => cb(await api.listMensagens(agId).catch(() => []))).subscribe();
    return () => { sb().removeChannel(ch); };
  },

  // ───────────── segurança ─────────────
  async sos(a: Agendamento, pos: LatLng | null): Promise<void> {
    const u = me();
    const p = pos ?? { latitude: a.ponto_latitude, longitude: a.ponto_longitude };
    if (!hasBackend) {
      mudar((db) => { db.sosEventos.push({ id: E.novoId(), agendamento_id: a.id, ...p, criado_em: new Date().toISOString() }); });
      return;
    }
    const { error } = await sb().from('sos_eventos').insert({ agendamento_id: a.id, acionado_por: u.id, latitude: p.latitude, longitude: p.longitude });
    if (error) erro(error, 'Não foi possível acionar o SOS. Ligue 190.');
  },

  async denunciar(d: Denuncia): Promise<void> {
    if (!hasBackend) {
      await wait(400);
      mudar((db, uid) => E.denunciar(db, uid, { agendamentoId: d.agendamentoId, motivo: d.motivo, descricao: d.descricao, bloquear: d.bloquear, denunciadoId: d.denunciadoId }));
      return;
    }
    await rpc('denunciar', {
      p_agendamento: d.agendamentoId ?? null, p_motivo: d.motivo, p_descricao: d.descricao?.trim() || null,
      p_bloquear: !!d.bloquear, p_denunciado: d.denunciadoId ?? null,
    }, 'Não foi possível enviar a denúncia.');
  },

  async bloquear(usuarioId: string): Promise<void> {
    if (!hasBackend) { mudar((db, uid) => E.bloquear(db, uid, usuarioId)); return; }
    await rpc('bloquear_usuario', { p_usuario: usuarioId }, 'Não foi possível bloquear.');
  },
  async desbloquear(usuarioId: string): Promise<void> {
    if (!hasBackend) { mudar((db, uid) => E.desbloquear(db, uid, usuarioId)); return; }
    await rpc('desbloquear_usuario', { p_usuario: usuarioId }, 'Não foi possível desbloquear.');
  },
  async bloqueios(): Promise<Bloqueado[]> {
    if (!hasBackend) return ler((db, uid) => E.meusBloqueios(db, uid));
    return (await rpc<Bloqueado[]>('meus_bloqueios')) ?? [];
  },

  /** Link de acompanhamento válido por 4 horas. */
  async criarCompartilhamento(a: Agendamento): Promise<{ url: string; expiraEm: string }> {
    const expira = expiracaoCompartilhamento().toISOString();
    if (!hasBackend) {
      const token = Array.from({ length: 32 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
      mudar((db) => { db.compartilhamentos.push({ token, agendamento_id: a.id, expira_em: expira }); });
      return { url: linkAcompanhamento(token), expiraEm: expira };
    }
    const token = await rpc<string>('criar_compartilhamento', { p_agendamento: a.id }, 'Não foi possível criar o link.');
    return { url: linkAcompanhamento(token), expiraEm: expira };
  },

  /** Posição do personal (mapa ao vivo). */
  async posicaoPersonal(a: Agendamento): Promise<LatLng | null> {
    if (!hasBackend) {
      const st = useDemoStore.getState();
      const base = st.posicaoPersonal[a.id] ?? { latitude: a.ponto_latitude + 0.0004, longitude: a.ponto_longitude - 0.0003 };
      const next = { latitude: base.latitude + (Math.random() - 0.5) * 0.00006, longitude: base.longitude + (Math.random() - 0.5) * 0.00006 };
      st.posicaoPersonal[a.id] = next;
      return next;
    }
    const { data } = await sb().rpc('personais_publicos').select('latitude,longitude').eq('id', a.personal_id).maybeSingle();
    return data ? { latitude: Number(data.latitude), longitude: Number(data.longitude) } : null;
  },

  // ───────────── aluno: créditos e saúde ─────────────
  async creditos(): Promise<Creditos> {
    if (!hasBackend) return ler((db, uid) => E.meusCreditos(db, uid));
    const r = await rpc<any>('meus_creditos', undefined, 'Não foi possível carregar seus créditos.');
    return { saldo: num(r?.saldo), itens: (r?.itens ?? []).map((i: any) => ({ ...i, valor: num(i.valor), saldo: num(i.saldo) })) };
  },

  async parq(): Promise<Parq> {
    if (!hasBackend) return ler((db, uid) => E.meuParq(db, uid));
    return (await rpc<Parq>('meu_parq', undefined, 'Não foi possível carregar o questionário.')) ?? { respondido: false, valido: false };
  },

  async salvarParq(respostas: boolean[], observacoes: string, liberacaoMedica: boolean, consentimento: boolean): Promise<Parq> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.salvarParq(db, uid, respostas, observacoes, liberacaoMedica, consentimento)); }
    return rpc<Parq>('salvar_parq', {
      p_respostas: respostas, p_observacoes: observacoes.trim() || null, p_liberacao_medica: liberacaoMedica, p_consentimento: consentimento,
    }, 'Não foi possível salvar o questionário.');
  },

  // ───────────── personal: perfil, carteira e saques ─────────────
  async atualizarPersonal(patch: Partial<Pick<PersonalResumo, 'disponivel' | 'mensagem_disponibilidade' | 'sinal_verde_ativo' | 'sinal_verde_local' | 'bio' | 'preco_hora' | 'preco_pessoa_extra' | 'especialidades' | 'galeria_urls' | 'latitude' | 'longitude' | 'bairro'>>): Promise<void> {
    const u = me();
    if (!u.personalId) return;
    if (patch.preco_hora != null && patch.preco_pessoa_extra != null && patch.preco_pessoa_extra > patch.preco_hora) {
      throw new Error('O valor por pessoa extra não pode passar do preço da sessão.');
    }
    const extra: Record<string, unknown> = {};
    if (patch.sinal_verde_ativo !== undefined) extra.sinal_verde_ate = patch.sinal_verde_ativo ? new Date(Date.now() + 4 * 3_600_000).toISOString() : null;
    if (!hasBackend) {
      mudar((db) => { db.personals = db.personals.map((p) => (p.id === u.personalId ? { ...p, ...patch, ...extra } : p)); });
      return;
    }
    const { error } = await sb().from('personal_trainers').update({ ...patch, ...extra }).eq('id', u.personalId);
    if (error) erro(error, error.code === '23514' ? 'Confira os valores: o preço por pessoa extra não pode passar do preço da sessão.' : 'Não foi possível salvar.');
  },

  /** Perfil profissional do próprio personal, inclusive antes da validação do CREF. */
  async meuPersonal(): Promise<PersonalResumo | null> {
    const u = me();
    if (!u.personalId) return null;
    if (!hasBackend) {
      const { db } = useDemoStore.getState();
      const p = db.personals.find((x) => x.id === u.personalId);
      return p ? { ...p, no_catalogo: p.cref_validado !== false, treinos_concluidos: E.treinosConcluidos(db, p.id) } : null;
    }
    const { data: r, error } = await sb()
      .from('personal_trainers')
      .select('id,profile_id,cref,cref_validado,especialidades,preco_hora,preco_pessoa_extra,bio,galeria_urls,disponivel,mensagem_disponibilidade,latitude,longitude,bairro,sinal_verde_ativo,sinal_verde_local,sinal_verde_ate,suspenso_ate')
      .eq('id', u.personalId)
      .maybeSingle();
    if (error) erro(error, 'Não foi possível carregar seu perfil.');
    if (!r) return null;
    const publico = r.cref_validado ? (await api.listPersonals()).find((x) => x.id === r.id) : undefined;
    return {
      id: r.id, profile_id: r.profile_id, nome: u.nome, avatar_url: u.avatar_url ?? '', cref: r.cref,
      especialidades: r.especialidades ?? [], preco_hora: num(r.preco_hora), preco_pessoa_extra: num(r.preco_pessoa_extra),
      bio: r.bio ?? '', galeria_urls: r.galeria_urls ?? [], disponivel: r.disponivel, mensagem_disponibilidade: r.mensagem_disponibilidade ?? '',
      latitude: num(r.latitude), longitude: num(r.longitude), bairro: r.bairro,
      sinal_verde_ativo: r.sinal_verde_ativo && (!r.sinal_verde_ate || new Date(r.sinal_verde_ate) > new Date()),
      sinal_verde_local: r.sinal_verde_local, sinal_verde_ate: r.sinal_verde_ate,
      rating: publico?.rating ?? 0, total_avaliacoes: publico?.total_avaliacoes ?? 0, treinos_concluidos: publico?.treinos_concluidos ?? 0,
      cref_validado: r.cref_validado, no_catalogo: !!publico, suspenso_ate: r.suspenso_ate ?? null,
    };
  },

  async carteira(): Promise<Carteira> {
    if (!hasBackend) return ler((db, uid) => E.minhaCarteira(db, uid));
    return normCarteira(await rpc('minha_carteira', undefined, 'Não foi possível carregar a carteira.'));
  },

  async salvarRecebimento(titular: string, cpf: string, tipo: ChavePixTipo, chave: string): Promise<Carteira['recebimento']> {
    if (!hasBackend) { await wait(400); return mudar((db, uid) => E.salvarDadosRecebimento(db, uid, titular, cpf, tipo, chave)); }
    return rpc('salvar_dados_recebimento', { p_titular: titular, p_cpf: cpf, p_chave_tipo: tipo, p_chave: chave }, 'Não foi possível salvar os dados.');
  },

  async solicitarSaque(valor: number): Promise<{ id: string; valor: number; saldo: number }> {
    if (!hasBackend) { await wait(500); return mudar((db, uid) => E.solicitarSaque(db, uid, valor)); }
    const r = await rpc<any>('solicitar_saque', { p_valor: valor }, 'Não foi possível solicitar o saque.');
    return { id: r.id, valor: num(r.valor), saldo: num(r.saldo) };
  },

  async dashboard(): Promise<DashboardMetrics> {
    const [p, ags, carteira] = await Promise.all([api.meuPersonal(), api.listMeusAgendamentos(), api.carteira()]);
    const agora = new Date();
    const feitos = ags.filter((a) => a.status === 'concluido' || a.status === 'em_andamento' || a.status === 'nao_compareceu');
    const semanas = [0, 0, 0, 0];
    for (const a of feitos) {
      const dias = (agora.getTime() - new Date(a.inicio).getTime()) / 86_400_000;
      if (dias >= 0 && dias < 28) semanas[3 - Math.floor(dias / 7)]++;
    }
    const ativos: AgendamentoStatus[] = ['aguardando_grupo', 'confirmado', 'em_andamento'];
    return {
      carteira, treinosPorSemana: semanas, rating: p?.rating ?? 0, totalAvaliacoes: p?.total_avaliacoes ?? 0,
      hoje: ags.filter((a) => mesmoDia(new Date(a.inicio), agora) && (ativos.includes(a.status) || a.status === 'concluido')),
      proximos: ags.filter((a) => ativos.includes(a.status) && new Date(a.fim) > agora && !mesmoDia(new Date(a.inicio), agora)).slice(0, 5),
      contestacoesAbertas: ags.filter((a) => a.contestacao === 'aberta').length,
    };
  },

  async uploadImagem(bucket: 'avatars' | 'galeria', uri: string): Promise<string> {
    if (!hasBackend) return uri;
    const u = me();
    const res = await fetch(uri);
    const buf = await (await res.blob()).arrayBuffer();
    const path = `${u.id}/${Date.now()}.jpg`;
    const { error } = await sb().storage.from(bucket).upload(path, buf, { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error('Falha no envio da imagem.');
    return sb().storage.from(bucket).getPublicUrl(path).data.publicUrl;
  },
};

/** Publica a posição do usuário durante o Sinal Verde (alimenta o link de compartilhamento). */
export async function publicarPosicao(agId: string, pos: LatLng): Promise<void> {
  if (!hasBackend) return;
  await sb().rpc('publicar_posicao', { p_agendamento: agId, p_lat: pos.latitude, p_lng: pos.longitude });
}

/** Link que abre o convite direto no app. */
export const linkConvite = (codigo: string) => `personalprime://convite/${codigo}`;
/** Código do convite em dois blocos, mais fácil de ditar: K7M2-Q9PX. */
export const codigoLegivel = (codigo: string) => (codigo.length === 8 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo);
