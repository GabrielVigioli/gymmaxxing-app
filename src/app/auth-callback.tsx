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
// No login com Google a tela de Login também troca o code; com PKCE a segunda
// troca falha e é capturada (se já há sessão, segue normal). Link de
// confirmação aberto em outro aparelho também falha: sem sessão, o Login
// avisa que o e-mail pode já estar confirmado
export default function AuthCallback() {
  const { t } = useI18n();
  const url = Linking.useLinkingURL();
  const done = useRef(false);
  // Troca em andamento: o timer não pode mandar para o Login no meio dela
  const exchanging = useRef(false);
  const timedOut = useRef(false);

  const finish = async (linkFailed = false) => {
    if (done.current) return;
    done.current = true;

    const { data } = await supabase.auth.getSession();
    if (data.session) {
      router.replace(await getPostLoginRoute());
    } else if (linkFailed) {
      router.replace({ pathname: "/Login", params: { confirmed: "1" } });
    } else {
      router.replace("/Login");
    }
  };

  useEffect(() => {
    if (!url || done.current) return;

    exchanging.current = true;
    createSessionFromUrl(url)
      .then((created) => {
        exchanging.current = false;
        // Link sem code: espera outro link ou o timer
        if (created || timedOut.current) finish();
      })
      .catch((error) => {
        exchanging.current = false;
        console.log("Erro no link de login:", error);
        finish(true);
      });
  }, [url]);

  useEffect(() => {
    const timer = setTimeout(() => {
      timedOut.current = true;
      if (!exchanging.current) finish();
    }, FALLBACK_MS);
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
