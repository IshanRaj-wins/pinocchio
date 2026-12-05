import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseEnv } from './env';

let client: SupabaseClient | undefined;

/** Service-role Supabase client (bypasses RLS). Server only. The register table has no anon access at all. */
export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const env = supabaseEnv();
  client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
