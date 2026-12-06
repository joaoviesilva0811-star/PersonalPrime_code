import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Projeto Supabase de produção. A URL e a chave publicável são públicas por
 * natureza (vão dentro de todo app instalado); a proteção dos dados está nas
 * políticas de RLS e nas funções do banco. Variáveis de ambiente sobrepõem.
 */
const PRODUCAO = {
  url: 'https://kwawswgixbogsxguugme.supabase.co',
  chave: 'sb_publishable_03o2CCEYG5kRz8dwYtY0Rw_LcM2-Csl',
};

/** Prévia offline para capturas de tela e testes de interface (EXPO_PUBLIC_PREVIEW=1). */
export const isPreview = process.env.EXPO_PUBLIC_PREVIEW === '1';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || PRODUCAO.url;
const chave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || PRODUCAO.chave;

export const hasBackend = !isPreview;

export const supabase: SupabaseClient | null = hasBackend
  ? createClient(SUPABASE_URL, chave, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function sb(): SupabaseClient {
  if (!supabase) throw new Error('Sem conexão com o servidor.');
  return supabase;
}

/** Link público de acompanhamento do treino (Edge Function "acompanhar"). */
export const linkAcompanhamento = (token: string) => `${SUPABASE_URL}/functions/v1/acompanhar?t=${token}`;
