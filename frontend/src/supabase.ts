import { createClient } from '@supabase/supabase-js'
import { ANON, setTokenProvider } from './api'

const SUPABASE_URL = 'https://ylmwwwtnqhqjtufqmctf.supabase.co'

export const supabase = createClient(SUPABASE_URL, ANON)

// O supabase-js renova o access_token sozinho; ler por ele garante token válido nas chamadas
// à Edge Function — ler o localStorage na mão devolvia token expirado e a ação voltava 401.
setTokenProvider(async () => {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? ANON
})
