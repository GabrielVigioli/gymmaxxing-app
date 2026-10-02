import { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// Usuário da sessão guardada no aparelho. Diferente de auth.getUser(), não faz
// chamada de rede: sem internet getUser() devolve null e as telas mandavam o
// usuário para o Login (parecia deslogado). O servidor continua validando cada
// requisição pelo token, então ler a sessão local é seguro para identificar a conta
export async function getCurrentUser(): Promise<User | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user ?? null;
}
