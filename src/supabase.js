import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Mesmo projeto do Ilha do Bolão (usuários compartilhados), dados no schema "top20".
// Sem as variáveis, o app roda em "modo local" (só no navegador, sem login/ranking).
export const supabase = url && key ? createClient(url, key, {
  db: { schema: 'top20' },
  // PKCE: o login volta com um código de uso único (?code=), nunca com o token no endereço
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
}) : null;
export const ONLINE = !!supabase;
