import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const normalizedSupabaseUrl = supabaseUrl?.trim().replace(/\/rest\/v1\/?$/, '');

export const isSupabaseConfigured = Boolean(normalizedSupabaseUrl && supabaseAnonKey?.trim());
export const supabase = isSupabaseConfigured
  ? createClient(normalizedSupabaseUrl!, supabaseAnonKey!.trim(), { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
