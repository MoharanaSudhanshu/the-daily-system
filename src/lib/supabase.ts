import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const normalizedUrl = rawUrl.replace(/\/+$/, '');
const isValidUrl = /^https:\/\/.+/i.test(normalizedUrl);

export const isSupabaseConfigured = Boolean(isValidUrl && rawAnonKey);

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    '[Supabase] Missing or invalid VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Running with placeholder client.'
  );
}

export const supabase = createClient(
  isValidUrl ? normalizedUrl : 'https://placeholder.supabase.co',
  rawAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storageKey: 'tds_supabase_auth',
    },
  }
);