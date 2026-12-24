import { Platform } from 'react-native';
import { VERSAO_DOCS, contratoDe, docsDoAceite } from '@/lib/legal';
import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { AppUser, Role } from '@/types';
import { hasBackend, supabase, sb } from '@/lib/backend';
import { marcarTutorial } from '@/lib/tutorial';
import { DEMO_ALUNO, DEMO_PERSONAL, criarPersonalDemo } from '@/store/demoStore';

export interface SignUpData {
  role: Role;
  nome: string;
  email: string;
  senha: string;
  telefone: string;
  data_nascimento?: string;
  cref?: string;
  especialidades?: string[];
  preco_hora?: number;
  bio?: string;
  nome_emergencia?: string;
  telefone_emergencia?: string;
}

interface AuthState {
  user: AppUser | null;
  session: Session | null;
  loading: boolean;
  recuperando: boolean;
  atualizarSenha: (nova: string) => Promise<void>;
  init: () => Promise<void>;
  /** Retorna false quando o projeto exige confirmar o e-mail antes de ter sessão. */
  signUp: (d: SignUpData) => Promise<boolean>;
  signIn: (email: string, senha: string) => Promise<void>;
  signInDemo: (role: Role) => void;
  signOut: () => Promise<void>;
  updateProfile: (d: Partial<AppUser>) => Promise<void>;
  recuperarSenha: (email: string) => Promise<void>;
  enviarOtp: (telefone: string) => Promise<void>;
  verificarOtp: (telefone: string, codigo: string) => Promise<void>;
  marcarVerificado: () => void;
  aceitarContrato: () => Promise<void>;
}

async function carregarUsuario(session: Session): Promise<AppUser> {
  const c = sb();
  const { data: p, error } = await c.from('profiles').select('*').eq('id', session.user.id).single();
  if (error || !p) throw new Error('Perfil não encontrado.');
  let personalId: string | null = null;
  if (p.role === 'personal') {
    const { data: pt } = await c.from('personal_trainers').select('id').eq('profile_id', p.id).maybeSingle();
    personalId = pt?.id ?? null;
  }
  // O contrato precisa estar aceito na versão atual; quem aceitou uma anterior vê o que mudou e aceita de novo.
  const { data: aceite } = await c.from('consentimentos').select('aceito_em,versao').eq('user_id', p.id)
    .eq('documento', contratoDe(p.role)).order('aceito_em', { ascending: false }).limit(1).maybeSingle();
  return {
    id: p.id, role: p.role, nome: p.nome, email: session.user.email ?? '', telefone: p.telefone ?? '',
    avatar_url: p.avatar_url, nome_emergencia: p.nome_emergencia, telefone_emergencia: p.telefone_emergencia,
    personalId, telefoneVerificado: Boolean(session.user.phone_confirmed_at),
    contratoAceitoEm: aceite?.versao === VERSAO_DOCS ? aceite.aceito_em : null,
    contratoDesatualizado: !!aceite && aceite.versao !== VERSAO_DOCS,
  };
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: true,
  recuperando: false,

  init: async () => {
    if (!hasBackend || !supabase) return set({ loading: false });
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) set({ session: data.session, user: await carregarUsuario(data.session) });
    } catch {
      /* sessão inválida: segue deslogado */
    }
    set({ loading: false });
    supabase.auth.onAuthStateChange(async (e, session) => {
      if (e === 'PASSWORD_RECOVERY') { set({ recuperando: true }); }
      if (!session) return set({ session: null, user: null });
      try {
        set({ session, user: await carregarUsuario(session) });
      } catch {
        /* perfil ainda sendo criado pelo trigger */
      }
    });
  },

  signUp: async (d) => {
    if (!hasBackend) {
      const base = d.role === 'aluno' ? DEMO_ALUNO : DEMO_PERSONAL;
      const id = `demo-${d.role}-novo`;
      set({
        user: {
          ...base, id, nome: d.nome, email: d.email, telefone: d.telefone, avatar_url: null,
          nome_emergencia: d.nome_emergencia ?? null, telefone_emergencia: d.telefone_emergencia ?? null,
          personalId: d.role === 'personal' ? criarPersonalDemo(id, d) : null,
          telefoneVerificado: false, contratoAceitoEm: null,
        },
      });
      return true;
    }
    const { data, error } = await sb().auth.signUp({
      email: d.email.trim(),
      password: d.senha,
      options: {
        data: {
          role: d.role, nome: d.nome, telefone: d.telefone, data_nascimento: d.data_nascimento ?? null,
          cref: d.cref ?? null, especialidades: d.especialidades ?? [], preco_hora: d.preco_hora ?? null,
          bio: d.bio ?? null, nome_emergencia: d.nome_emergencia ?? null, telefone_emergencia: d.telefone_emergencia ?? null,
        },
      },
    });
    if (error) throw new Error(traduzErro(error.message));
    return Boolean(data.session);
  },

  signIn: async (email, senha) => {
    if (!hasBackend) throw new Error('Sem conexão com o servidor. Tente novamente.');
    const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(traduzErro(error.message));
  },

  signInDemo: (role) => set({ user: role === 'aluno' ? { ...DEMO_ALUNO } : { ...DEMO_PERSONAL }, session: null }),

  signOut: async () => {
    if (supabase) await supabase.auth.signOut();
    set({ user: null, session: null });
  },

  updateProfile: async (d) => {
    const u = get().user;
    if (!u) return;
    if (hasBackend) {
      const { error } = await sb()
        .from('profiles')
        .update({
          nome: d.nome ?? u.nome, telefone: d.telefone ?? u.telefone, avatar_url: d.avatar_url ?? u.avatar_url,
          nome_emergencia: d.nome_emergencia ?? u.nome_emergencia, telefone_emergencia: d.telefone_emergencia ?? u.telefone_emergencia,
        })
        .eq('id', u.id);
      if (error) throw new Error(error.message);
    }
    set({ user: { ...u, ...d } });
  },

  atualizarSenha: async (nova) => {
    if (!hasBackend) return;
    const { error } = await sb().auth.updateUser({ password: nova });
    if (error) throw new Error(traduzErro(error.message));
    set({ recuperando: false });
  },

  aceitarContrato: async () => {
    const u = get().user;
    if (!u) return;
    let quando = new Date().toISOString();
    if (hasBackend) {
      const { data, error } = await sb().rpc('aceitar_contrato', { p_versao: VERSAO_DOCS, p_docs: docsDoAceite(u.role), p_plataforma: Platform.OS });
      if (error) throw new Error('Não foi possível registrar o aceite. Tente novamente.');
      if (data) quando = String(data);
    }
    // primeira vez no app (não é a troca de versão do contrato): o tutorial abre ao chegar nas abas
    if (!u.contratoDesatualizado) await marcarTutorial(u.id, 'pendente');
    set({ user: { ...u, contratoAceitoEm: quando, contratoDesatualizado: false } });
  },

  recuperarSenha: async (email) => {
    if (!hasBackend) return;
    const { error } = await sb().auth.resetPasswordForEmail(email.trim());
    if (error) throw new Error(traduzErro(error.message));
  },

  enviarOtp: async (telefone) => {
    if (!hasBackend) return; // demo: código fixo 123456
    const e164 = '+55' + telefone.replace(/\D/g, '');
    const { error } = await sb().auth.updateUser({ phone: e164 });
    if (error) throw new Error(traduzErro(error.message));
  },

  verificarOtp: async (telefone, codigo) => {
    if (!hasBackend) {
      if (codigo !== '123456') throw new Error('Código inválido. Confira o SMS e tente de novo.');
      return get().marcarVerificado();
    }
    const e164 = '+55' + telefone.replace(/\D/g, '');
    const { error } = await sb().auth.verifyOtp({ phone: e164, token: codigo, type: 'phone_change' });
    if (error) throw new Error('Código inválido ou expirado.');
    get().marcarVerificado();
  },

  marcarVerificado: () => {
    const u = get().user;
    if (u) set({ user: { ...u, telefoneVerificado: true } });
  },
}));

function traduzErro(m: string): string {
  const x = m.toLowerCase();
  if (x.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (x.includes('already registered')) return 'Este e-mail já está cadastrado.';
  if (x.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  if (x.includes('rate limit')) return 'Muitas tentativas. Aguarde um instante.';
  if (x.includes('password')) return 'Senha inválida. Use 8+ caracteres, maiúscula, número e símbolo.';
  return m;
}
