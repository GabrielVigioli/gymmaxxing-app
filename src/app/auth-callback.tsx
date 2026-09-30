import { useEffect, useRef } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import * as Linking from "expo-linking";
import { supabase } from "@/lib/supabase";
import { createSessionFromUrl } from "@/lib/auth";
import { getPostLoginRoute } from "@/lib/profile";
import { useI18n } from "@/i18n";

// Sem link com login depois disso, segue com a sessão que existir
const FALLBACK_MS = 3000;

// Destino dos links de volta: confirmação de email e login com Google.
// No login com Google a tela de Login também cria a sessão; criar duas
// vezes com os mesmos tokens não tem problema
export default function AuthCallback() {
  const { t } = useI18n();
  const url = Linking.useLinkingURL();
  const done = useRef(false);

  const finish = async () => {
    if (done.current) return;
    done.current = true;

    const { data } = await supabase.auth.getSession();
    router.replace(data.session ? await getPostLoginRoute() : "/Login");
  };

  useEffect(() => {
    if (!url || done.current) return;

    createSessionFromUrl(url)
      .then((created) => {
        if (created) finish();
      })
      .catch((error) => {
        console.log("Erro no link de login:", error);
        finish();
      });
  }, [url]);

  useEffect(() => {
    const timer = setTimeout(finish, FALLBACK_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
      <ActivityIndicator size="large" color="#22c55e" />
      <Text className="mt-4 text-base text-neutral-400">
        {t.auth.signingIn}
      </Text>
    </View>
  );
}
