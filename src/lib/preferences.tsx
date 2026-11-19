import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "@/lib/supabase";
import { UnitSystem } from "@/utils/units";

import { getCurrentUser } from "@/lib/currentUser";
export type Sex = "male" | "female";

export type Profile = {
  name: string;
  unitSystem: UnitSystem;
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  weightKg: number | null;
};

type PreferencesValue = {
  profile: Profile | null;
  unitSystem: UnitSystem;
  refresh: () => Promise<void>;
};

const PreferencesContext = createContext<PreferencesValue>({
  profile: null,
  unitSystem: "metric",
  refresh: async () => {},
});

// Lê o perfil do usuário logado: null = sem login, undefined = falha (mantém o atual)
const carregarPerfil = async (): Promise<Profile | null | undefined> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.log("Erro ao carregar preferências:", error);
    return undefined;
  }

  return {
    name: user.user_metadata.name ?? "",
    unitSystem: data?.unit_system === "imperial" ? "imperial" : "metric",
    sex: data?.sex === "male" || data?.sex === "female" ? data.sex : null,
    birthYear: data?.birth_year ?? null,
    heightCm: data?.height_cm ?? null,
    weightKg: data?.weight_kg ?? null,
  };
};

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);

  // O setState fica no .then: o efeito só dispara a leitura
  const refresh = useCallback(
    () =>
      carregarPerfil().then((perfil) => {
        if (perfil !== undefined) setProfile(perfil);
      }),
    [],
  );

  useEffect(() => {
    refresh();

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        refresh();
      }
    });

    return () => data.subscription.unsubscribe();
  }, [refresh]);

  return (
    <PreferencesContext.Provider
      value={{
        profile,
        unitSystem: profile?.unitSystem ?? "metric",
        refresh,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export const usePreferences = () => useContext(PreferencesContext);
