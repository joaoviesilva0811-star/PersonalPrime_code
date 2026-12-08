/**
 * Camada de dados única. Cada função usa Supabase se configurado; senão, o demoStore em memória.
 * As telas nunca falam direto com Supabase.
 */
import type { Agendamento, Avaliacao, Cobranca, LatLng, LocalTipo, Mensagem, PersonalResumo } from '@/types';
import { hasBackend, linkAcompanhamento, sb } from '@/lib/backend';
import { useAuth } from '@/store/authStore';
import { useDemoStore } from '@/store/demoStore';
import {
  dentroDoRaio, expiracaoCompartilhamento, expiracaoReserva, mesmoDia, previewRepasse,
  reembolsoCancelamentoAluno, reembolsoCancelamentoPersonal, personalAusente, CHECKIN_RAIO_M,
} from '@/lib/rules';

const demo = () => useDemoStore.getState();
const me = () => {
  const u = useAuth.getState().user;
  if (!u) throw new Error('Sessão expirada. Entre novamente.');
  return u;
};
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export interface NovoAgendamento {
  personal: PersonalResumo;
  inicio: Date;
  participantes: number;
  local_tipo: LocalTipo;
  local_nome: string;
  ponto: LatLng;
}

export interface DashboardMetrics {
  brutoMes: number;
  liquidoMes: number;
  treinosPorSemana: number[]; // 4 semanas (mais antiga → atual)
  rating: number;
  totalAvaliacoes: number;
  hoje: Agendamento[];
}

function expirarPendentes(list: Agendamento[]): Agendamento[] {
  const now = Date.now();
  return list.map((a) =>
    a.status === 'pendente_pagamento' && a.expira_em && new Date(a.expira_em).getTime() <= now
      ? { ...a, status: 'cancelado_aluno' as const }
      : a,
  );
}

export const api = {
  // ───────────── privacidade (LGPD) ─────────────
  async exportarMeusDados(): Promise<string> {
    if (!hasBackend) return JSON.stringify({ aviso: 'Modo demo: dados em memória', exportado_em: new Date().toISOString(), agendamentos: demo().agendamentos }, null, 2);
    const { data, error } = await sb().rpc('exportar_meus_dados');
    if (error) throw new Error(error.message);
    return JSON.stringify(data, null, 2);
  },
  async excluirMinhaConta(): Promise<void> {
    if (!hasBackend) return;
    const { error } = await sb().rpc('excluir_minha_conta');
    if (error) throw new Error(error.message);
  },

  // ───────────── catálogo ─────────────
  async listPersonals(): Promise<PersonalResumo[]> {
    if (!hasBackend) { await wait(); return demo().personals; }
    const { data, error } = await sb().rpc('personais_publicos').select('*').limit(300);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p: any) => ({ ...p, preco_hora: Number(p.preco_hora), latitude: Number(p.latitude), longitude: Number(p.longitude), rating: Number(p.rating ?? 0), total_avaliacoes: Number(p.total_avaliacoes ?? 0), galeria_urls: p.galeria_urls ?? [], especialidades: p.especialidades ?? [] }));
  },

  async getPersonal(id: string): Promise<PersonalResumo | null> {
    if (!hasBackend) return demo().personals.find((p) => p.id === id) ?? null;
    return (await api.listPersonals()).find((p) => p.id === id) ?? null;
  },

  async listAvaliacoes(personalId: string): Promise<Avaliacao[]> {
    if (!hasBackend) return demo().avaliacoes.filter((a) => a.personal_id === personalId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const { data, error } = await sb().rpc('avaliacoes_do_personal', { p_personal: personalId }).select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Avaliacao[];
  },

  /** Horários ocupados do personal em um dia (início de cada slot). */
  async ocupados(personalId: string, dia: Date): Promise<Date[]> {
    if (!hasBackend) {
      return expirarPendentes(demo().agendamentos)
        .filter((a) => a.personal_id === personalId && !a.status.startsWith('cancelado') && mesmoDia(new Date(a.inicio), dia))
        .map((a) => new Date(a.inicio));
    }
    const ini = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
    const fim = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
    const { data, error } = await sb().rpc('horarios_ocupados', { p_personal: personalId, p_de: ini.toISOString(), p_ate: fim.toISOString() });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r: { inicio: string }) => new Date(r.inicio));
  },

  // ───────────── favoritos ─────────────
  async listFavoritos(): Promise<string[]> {
    me();
    if (!hasBackend) { await wait(80); return [...demo().favoritos]; }
    const { data, error } = await sb().rpc('meus_favoritos');
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown[]).map((x) => (typeof x === 'string' ? x : String((x as Record<string, unknown>).meus_favoritos ?? x)));
  },

  /** Marca ou desmarca; devolve true quando passou a ser favorito. */
  async alternarFavorito(personalId: string): Promise<boolean> {
    me();
    if (!hasBackend) {
      const tem = demo().favoritos.includes(personalId);
      demo().patch((st) => ({ favoritos: tem ? st.favoritos.filter((f) => f !== personalId) : [personalId, ...st.favoritos] }));
      return !tem;
    }
    const { data, error } = await sb().rpc('alternar_favorito', { p_personal: personalId });
    if (error) throw new Error(error.message);
    return Boolean(data);
  },

  // ───────────── agendamento ─────────────
  async criarAgendamento(n: NovoAgendamento): Promise<Agendamento> {
    const u = me();
    if (!u.telefoneVerificado) throw new Error('Verifique seu telefone antes de agendar.'); // RN01
    const fim = new Date(n.inicio.getTime() + 3_600_000);
    const valor = n.personal.preco_hora; // total da sessão; participantes só dividem
    if (!hasBackend) {
      const ocupados = await api.ocupados(n.personal.id, n.inicio);
      if (ocupados.some((o) => o.getTime() === n.inicio.getTime())) throw new Error('Esse horário acabou de ser reservado.');
      const ag: Agendamento = {
        id: demo().novoId(), aluno_id: u.id, personal_id: n.personal.id, aluno_nome: u.nome,
        personal_nome: n.personal.nome, personal_avatar: n.personal.avatar_url,
        inicio: n.inicio.toISOString(), fim: fim.toISOString(), valor, participantes: n.participantes,
        status: 'pendente_pagamento', local_tipo: n.local_tipo, local_nome: n.local_nome,
        ponto_latitude: n.ponto.latitude, ponto_longitude: n.ponto.longitude, avaliado: false,
        expira_em: expiracaoReserva().toISOString(),
      };
      demo().patch((s) => ({ agendamentos: [ag, ...s.agendamentos] }));
      return ag;
    }
    const { data, error } = await sb().rpc('criar_agendamento', {
      p_personal: n.personal.id, p_inicio: n.inicio.toISOString(), p_fim: fim.toISOString(),
      p_participantes: n.participantes, p_local_tipo: n.local_tipo, p_local_nome: n.local_nome,
      p_lat: n.ponto.latitude, p_lng: n.ponto.longitude,
    });
    if (error) throw new Error(error.message.includes('ocupado') ? 'Esse horário acabou de ser reservado.' : error.message);
    return api.getAgendamento(data as string) as Promise<Agendamento>;
  },

  async criarCobranca(ag: Agendamento): Promise<Cobranca> {
    if (!hasBackend) {
      await wait(500);
      const code = `00020126580014BR.GOV.BCB.PIX0136pp-${ag.id}5204000053039865406${ag.valor.toFixed(2)}5802BR5913PERSONAL PRIME6009SAO PAULO62070503***6304ABCD`;
      return { codigoPix: code, expiraEm: ag.expira_em ?? expiracaoReserva().toISOString() };
    }
    const { data, error } = await sb().functions.invoke('criar-cobranca', {
      body: { agendamentoId: ag.id, valor: ag.valor, descricao: `Treino com ${ag.personal_nome}` },
    });
    if (error) throw new Error('Não foi possível gerar o Pix. Tente novamente.');
    return data as Cobranca;
  },

  /** Somente modo demo — em produção o webhook do gateway confirma o pagamento. */
  async simularPagamento(id: string) {
    if (hasBackend) return;
    demo().patch((s) => ({ agendamentos: s.agendamentos.map((a) => (a.id === id ? { ...a, status: 'confirmado', expira_em: null } : a)) }));
    const a = demo().agendamentos.find((x) => x.id === id);
    if (a) {
      demo().patch((s) => ({
        mensagens: { ...s.mensagens, [id]: [{ id: demo().novoId(), agendamento_id: id, autor_id: demo().personals.find((p) => p.id === a.personal_id)?.profile_id ?? 'x', texto: 'Pagamento confirmado! Qualquer dúvida é só chamar por aqui.', criado_em: new Date().toISOString() }] },
      }));
    }
  },

  async getAgendamento(id: string): Promise<Agendamento | null> {
    if (!hasBackend) return expirarPendentes(demo().agendamentos).find((a) => a.id === id) ?? null;
    const { data, error } = await sb().rpc('meus_agendamentos').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? normAg(data) : null;
  },

  async listMeusAgendamentos(): Promise<Agendamento[]> {
    const u = me();
    if (!hasBackend) {
      return expirarPendentes(demo().agendamentos)
        .filter((a) => (u.role === 'aluno' ? a.aluno_id === u.id : a.personal_id === u.personalId))
        .sort((a, b) => a.inicio.localeCompare(b.inicio));
    }
    const col = u.role === 'aluno' ? 'aluno_id' : 'personal_id';
    const val = u.role === 'aluno' ? u.id : u.personalId;
    const { data, error } = await sb().rpc('meus_agendamentos').select('*').eq(col, val as string).order('inicio');
    if (error) throw new Error(error.message);
    return (data ?? []).map(normAg);
  },

  async cancelar(a: Agendamento): Promise<{ reembolso: number }> {
    const u = me();
    if (!hasBackend) {
      const pago = a.status !== 'pendente_pagamento';
      const r = u.role === 'aluno' ? reembolsoCancelamentoAluno(a.valor, new Date(a.inicio)) : reembolsoCancelamentoPersonal(a.valor);
      const reembolso = pago ? r.valor : 0;
      demo().patch((s) => ({
        agendamentos: s.agendamentos.map((x) => x.id === a.id ? { ...x, status: u.role === 'aluno' ? 'cancelado_aluno' : 'cancelado_personal', reembolso } : x),
      }));
      return { reembolso };
    }
    const { data, error } = await sb().functions.invoke('cancelar-agendamento', { body: { agendamentoId: a.id } });
    if (error) throw new Error('Não foi possível cancelar agora.');
    return { reembolso: Number((data as any)?.reembolso ?? 0) };
  },

  /** RN09 — no backend a validação de 50 m acontece na RPC; aqui só repassamos a posição. */
  async checkin(a: Agendamento, pos: LatLng, forcarDemo = false): Promise<Agendamento> {
    const u = me();
    if (!hasBackend) {
      if (!forcarDemo && !dentroDoRaio(pos, { latitude: a.ponto_latitude, longitude: a.ponto_longitude })) {
        throw new Error(`Você precisa estar a até ${CHECKIN_RAIO_M} m do ponto combinado.`);
      }
      const now = new Date().toISOString();
      const campo = u.role === 'aluno' ? 'checkin_aluno_em' : 'checkin_personal_em';
      demo().patch((s) => ({ agendamentos: s.agendamentos.map((x) => (x.id === a.id ? { ...x, [campo]: now } : x)) }));
      // demo: a outra parte "chega" em instantes
      setTimeout(() => {
        const outro = u.role === 'aluno' ? 'checkin_personal_em' : 'checkin_aluno_em';
        demo().patch((s) => ({
          agendamentos: s.agendamentos.map((x) => x.id === a.id ? { ...x, [outro]: new Date().toISOString(), status: 'em_andamento' } : x),
        }));
      }, 1800);
      return (await api.getAgendamento(a.id)) as Agendamento;
    }
    const { error } = await sb().rpc('fazer_checkin', { p_agendamento: a.id, p_lat: pos.latitude, p_lng: pos.longitude });
    if (error) throw new Error(error.message.includes('raio') ? `Você precisa estar a até ${CHECKIN_RAIO_M} m do ponto combinado.` : error.message);
    return (await api.getAgendamento(a.id)) as Agendamento;
  },

  async finalizar(a: Agendamento): Promise<void> {
    if (!hasBackend) {
      demo().patch((s) => ({ agendamentos: s.agendamentos.map((x) => (x.id === a.id ? { ...x, status: 'concluido' } : x)) }));
      return;
    }
    const { error } = await sb().rpc('finalizar_treino', { p_agendamento: a.id });
    if (error) throw new Error(error.message);
  },

  /** RN08 — personal ausente: aluno pode registrar cancelamento com reembolso total. */
  async registrarAusencia(a: Agendamento): Promise<boolean> {
    if (!personalAusente(new Date(a.inicio), a.checkin_personal_em ? new Date(a.checkin_personal_em) : null)) return false;
    if (!hasBackend) {
      demo().patch((s) => ({ agendamentos: s.agendamentos.map((x) => (x.id === a.id ? { ...x, status: 'cancelado_personal', reembolso: a.valor } : x)) }));
      return true;
    }
    const { error } = await sb().functions.invoke('cancelar-agendamento', { body: { agendamentoId: a.id, motivo: 'personal_ausente' } });
    if (error) throw new Error('Não foi possível registrar a ausência.');
    return true;
  },

  subscribeAgendamento(id: string, cb: (a: Agendamento) => void): () => void {
    if (!hasBackend) {
      return useDemoStore.subscribe((s) => { const a = s.agendamentos.find((x) => x.id === id); if (a) cb(a); });
    }
    const ch = sb().channel(`ag-${id}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'agendamentos', filter: `id=eq.${id}` },
      async () => { const a = await api.getAgendamento(id); if (a) cb(a); }).subscribe();
    return () => { sb().removeChannel(ch); };
  },

  // ───────────── chat (RN10) ─────────────
  async listMensagens(agId: string): Promise<Mensagem[]> {
    if (!hasBackend) return demo().mensagens[agId] ?? [];
    const { data, error } = await sb().from('mensagens').select('*').eq('agendamento_id', agId).order('criado_em');
    if (error) throw new Error(error.message);
    return (data ?? []) as Mensagem[];
  },
  async enviarMensagem(agId: string, texto: string): Promise<void> {
    const u = me();
    const t = texto.trim();
    if (!t) return;
    if (!hasBackend) {
      const m: Mensagem = { id: demo().novoId(), agendamento_id: agId, autor_id: u.id, texto: t, criado_em: new Date().toISOString() };
      demo().patch((s) => ({ mensagens: { ...s.mensagens, [agId]: [...(s.mensagens[agId] ?? []), m] } }));
      // resposta automática do "outro lado" para demonstrar o chat
      const ag = demo().agendamentos.find((x) => x.id === agId);
      setTimeout(() => {
        const autor = u.role === 'aluno' ? (demo().personals.find((p) => p.id === ag?.personal_id)?.profile_id ?? 'x') : (ag?.aluno_id ?? 'x');
        const r: Mensagem = { id: demo().novoId(), agendamento_id: agId, autor_id: autor, texto: 'Combinado! Te vejo lá', criado_em: new Date().toISOString() };
        demo().patch((s) => ({ mensagens: { ...s.mensagens, [agId]: [...(s.mensagens[agId] ?? []), r] } }));
      }, 1600);
      return;
    }
    const { error } = await sb().from('mensagens').insert({ agendamento_id: agId, autor_id: u.id, texto: t });
    if (error) throw new Error('Não foi possível enviar a mensagem.');
  },
  subscribeMensagens(agId: string, cb: (m: Mensagem[]) => void): () => void {
    if (!hasBackend) return useDemoStore.subscribe((s) => cb(s.mensagens[agId] ?? []));
    const ch = sb().channel(`msg-${agId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens', filter: `agendamento_id=eq.${agId}` },
      async () => cb(await api.listMensagens(agId))).subscribe();
    return () => { sb().removeChannel(ch); };
  },

  // ───────────── avaliação (RN15) ─────────────
  async avaliar(a: Agendamento, nota: number, comentario: string): Promise<void> {
    const u = me();
    if (a.avaliado) throw new Error('Este treino já foi avaliado.');
    if (a.status !== 'concluido') throw new Error('Só é possível avaliar treinos concluídos.');
    if (!hasBackend) {
      const av: Avaliacao = { id: demo().novoId(), aluno_id: u.id, aluno_nome: u.nome, personal_id: a.personal_id, agendamento_id: a.id, nota, comentario: comentario.trim(), created_at: new Date().toISOString() };
      demo().patch((s) => {
        const todas = [av, ...s.avaliacoes];
        const doP = todas.filter((x) => x.personal_id === a.personal_id);
        const media = doP.reduce((t, x) => t + x.nota, 0) / doP.length;
        return {
          avaliacoes: todas,
          agendamentos: s.agendamentos.map((x) => (x.id === a.id ? { ...x, avaliado: true } : x)),
          personals: s.personals.map((p) => (p.id === a.personal_id ? { ...p, rating: Math.round(media * 10) / 10, total_avaliacoes: p.total_avaliacoes + 1 } : p)),
        };
      });
      return;
    }
    const { error } = await sb().from('avaliacoes').insert({ aluno_id: u.id, personal_id: a.personal_id, agendamento_id: a.id, nota, comentario: comentario.trim() });
    if (error) throw new Error(error.code === '23505' ? 'Este treino já foi avaliado.' : error.message);
    // agendamentos.avaliado é atualizado por trigger no banco
  },

  // ───────────── segurança ─────────────
  async sos(a: Agendamento, pos: LatLng | null): Promise<void> {
    const u = me();
    const p = pos ?? { latitude: a.ponto_latitude, longitude: a.ponto_longitude };
    if (!hasBackend) {
      demo().patch((s) => ({ sosEventos: [...s.sosEventos, { id: demo().novoId(), agendamento_id: a.id, ...p, criado_em: new Date().toISOString() }] }));
      return;
    }
    const { error } = await sb().from('sos_eventos').insert({ agendamento_id: a.id, acionado_por: u.id, latitude: p.latitude, longitude: p.longitude });
    if (error) throw new Error(error.message);
  },

  async denunciar(a: Agendamento, motivo: string, descricao: string): Promise<void> {
    const u = me();
    if (!hasBackend) {
      demo().patch((s) => ({ denuncias: [...s.denuncias, { id: demo().novoId(), agendamento_id: a.id, motivo, descricao }] }));
      return;
    }
    const { error } = await sb().from('denuncias').insert({ agendamento_id: a.id, autor_id: u.id, motivo, descricao });
    if (error) throw new Error(error.message);
  },

  /** RN13 — link válido por 4 horas. */
  async criarCompartilhamento(a: Agendamento): Promise<{ url: string; expiraEm: string }> {
    const expira = expiracaoCompartilhamento().toISOString();
    if (!hasBackend) {
      const token = demo().novoId() + demo().novoId();
      demo().patch((s) => ({ compartilhamentos: [...s.compartilhamentos, { token, agendamento_id: a.id, expira_em: expira }] }));
      return { url: linkAcompanhamento(token.replace(/[^a-f0-9]/g, '').padEnd(32, '0').slice(0, 32)), expiraEm: expira };
    }
    const { data, error } = await sb().rpc('criar_compartilhamento', { p_agendamento: a.id });
    if (error) throw new Error(error.message);
    return { url: linkAcompanhamento(data as string), expiraEm: expira };
  },

  /** Posição do personal (mapa ao vivo). */
  async posicaoPersonal(a: Agendamento): Promise<LatLng | null> {
    if (!hasBackend) {
      const base = demo().posicaoPersonal[a.id] ?? { latitude: a.ponto_latitude + 0.0004, longitude: a.ponto_longitude - 0.0003 };
      const next = { latitude: base.latitude + (Math.random() - 0.5) * 0.00006, longitude: base.longitude + (Math.random() - 0.5) * 0.00006 };
      demo().posicaoPersonal[a.id] = next;
      return next;
    }
    const { data } = await sb().rpc('personais_publicos').select('latitude,longitude,sinal_verde_ativo').eq('id', a.personal_id).maybeSingle();
    return data ? { latitude: Number(data.latitude), longitude: Number(data.longitude) } : null;
  },

  // ───────────── personal ─────────────
  async atualizarPersonal(patch: Partial<Pick<PersonalResumo, 'disponivel' | 'mensagem_disponibilidade' | 'sinal_verde_ativo' | 'sinal_verde_local' | 'bio' | 'preco_hora' | 'especialidades' | 'galeria_urls' | 'latitude' | 'longitude' | 'bairro'>>): Promise<void> {
    const u = me();
    if (!u.personalId) return;
    const extra: Record<string, unknown> = {};
    if (patch.sinal_verde_ativo !== undefined) extra.sinal_verde_ate = patch.sinal_verde_ativo ? new Date(Date.now() + 4 * 3_600_000).toISOString() : null;
    if (!hasBackend) {
      demo().patch((s) => ({ personals: s.personals.map((p) => (p.id === u.personalId ? { ...p, ...patch, ...extra } : p)) }));
      return;
    }
    const { error } = await sb().from('personal_trainers').update({ ...patch, ...extra }).eq('id', u.personalId);
    if (error) throw new Error(error.message);
  },

  /** Perfil profissional do próprio personal, inclusive antes da validação do CREF. */
  async meuPersonal(): Promise<PersonalResumo | null> {
    const u = me();
    if (!u.personalId) return null;
    if (!hasBackend) { const p = await api.getPersonal(u.personalId); return p && { ...p, cref_validado: true }; }
    const { data: r, error } = await sb()
      .from('personal_trainers')
      .select('id,profile_id,cref,cref_validado,especialidades,preco_hora,bio,galeria_urls,disponivel,mensagem_disponibilidade,latitude,longitude,bairro,sinal_verde_ativo,sinal_verde_local,sinal_verde_ate')
      .eq('id', u.personalId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!r) return null;
    const publico = r.cref_validado ? (await api.listPersonals()).find((x) => x.id === r.id) : undefined;
    return {
      id: r.id, profile_id: r.profile_id, nome: u.nome, avatar_url: u.avatar_url ?? '', cref: r.cref,
      especialidades: r.especialidades ?? [], preco_hora: Number(r.preco_hora), bio: r.bio ?? '', galeria_urls: r.galeria_urls ?? [],
      disponivel: r.disponivel, mensagem_disponibilidade: r.mensagem_disponibilidade ?? '',
      latitude: Number(r.latitude), longitude: Number(r.longitude), bairro: r.bairro,
      sinal_verde_ativo: r.sinal_verde_ativo && (!r.sinal_verde_ate || new Date(r.sinal_verde_ate) > new Date()),
      sinal_verde_local: r.sinal_verde_local, sinal_verde_ate: r.sinal_verde_ate,
      rating: publico?.rating ?? 0, total_avaliacoes: publico?.total_avaliacoes ?? 0,
      cref_validado: r.cref_validado, no_catalogo: !!publico,
    };
  },

  async dashboard(): Promise<DashboardMetrics> {
    const u = me();
    const p = await api.meuPersonal();
    const ags = await api.listMeusAgendamentos();
    const agora = new Date();
    const pagos = ags.filter((a) => a.status === 'concluido' || a.status === 'em_andamento' || a.status === 'confirmado');
    const doMes = pagos.filter((a) => { const d = new Date(a.inicio); return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear(); });
    let brutoMes = doMes.reduce((t, a) => t + a.valor, 0);
    let liquidoMes = doMes.reduce((t, a) => t + previewRepasse(a.valor).personal, 0);
    if (hasBackend && u.personalId) {
      // valor líquido real vem da coluna gerada no banco (RN03)
      const ini = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString();
      const { data } = await sb().from('pagamentos').select('valor,valor_personal,agendamentos!inner(personal_id,inicio)').eq('status', 'pago').eq('agendamentos.personal_id', u.personalId).gte('agendamentos.inicio', ini);
      if (data) { brutoMes = data.reduce((t: number, r: any) => t + Number(r.valor), 0); liquidoMes = data.reduce((t: number, r: any) => t + Number(r.valor_personal), 0); }
    }
    const semanas = [0, 0, 0, 0];
    for (const a of pagos) {
      const dias = (agora.getTime() - new Date(a.inicio).getTime()) / 86_400_000;
      if (dias >= 0 && dias < 28) semanas[3 - Math.floor(dias / 7)]++;
    }
    return {
      brutoMes, liquidoMes, treinosPorSemana: semanas,
      rating: p?.rating ?? 0, totalAvaliacoes: p?.total_avaliacoes ?? 0,
      hoje: ags.filter((a) => mesmoDia(new Date(a.inicio), agora) && !a.status.startsWith('cancelado') && a.status !== 'pendente_pagamento'),
    };
  },

  async uploadImagem(bucket: 'avatars' | 'galeria', uri: string): Promise<string> {
    if (!hasBackend) return uri;
    const u = me();
    const res = await fetch(uri);
    const buf = await (await res.blob()).arrayBuffer();
    const path = `${u.id}/${Date.now()}.jpg`;
    const { error } = await sb().storage.from(bucket).upload(path, buf, { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error('Falha no upload da imagem.');
    return sb().storage.from(bucket).getPublicUrl(path).data.publicUrl;
  },
};

function normAg(r: any): Agendamento {
  return {
    ...r, valor: Number(r.valor), ponto_latitude: Number(r.ponto_latitude), ponto_longitude: Number(r.ponto_longitude),
    reembolso: r.reembolso != null ? Number(r.reembolso) : null, local_tipo: r.local_tipo ?? 'academia', local_nome: r.local_nome ?? '',
  };
}

/** Publica a posição do usuário durante o Sinal Verde (alimenta o link de compartilhamento). */
export async function publicarPosicao(agId: string, pos: LatLng): Promise<void> {
  if (!hasBackend) return;
  await sb().rpc('publicar_posicao', { p_agendamento: agId, p_lat: pos.latitude, p_lng: pos.longitude });
}
