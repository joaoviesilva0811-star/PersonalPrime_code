import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Sem as variáveis de ambiente o app roda 100% em memória (modo demo). */
export const hasBackend = Boolean(url && anon && !url.includes('SEU-PROJETO'));

export const supabase: SupabaseClient | null = hasBackend
  ? createClient(url as string, anon as string, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function sb(): SupabaseClient {
  if (!supabase) throw new Error('Backend não configurado (modo demo).');
  return supabase;
}
