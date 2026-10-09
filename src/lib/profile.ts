import type { Href } from "expo-router";
import { supabase } from "@/lib/supabase";

import { getCurrentUser } from "@/lib/currentUser";
import { takePendingInvite } from "@/lib/social";
export async function getPostLoginRoute(): Promise<Href> {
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

  if (!data) return "/Onboarding";
  // Convite aberto antes do login volta para a tela do convite
  const invite = await takePendingInvite();
  return invite ? (`/invite/${encodeURIComponent(invite)}` as Href) : "/(tabs)/Home";
}
