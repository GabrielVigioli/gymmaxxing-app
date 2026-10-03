import { supabase } from "@/lib/supabase";

import { getCurrentUser } from "@/lib/currentUser";
export async function getPostLoginRoute(): Promise<
  "/Onboarding" | "/(tabs)/Home"
> {
  const user = await getCurrentUser();

  if (!user) return "/(tabs)/Home";

  const { data, error } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.log("Erro ao buscar perfil:", error);
    return "/(tabs)/Home";
  }

  return data ? "/(tabs)/Home" : "/Onboarding";
}
