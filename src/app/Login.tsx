import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { getPostLoginRoute } from "@/lib/profile";
import GoogleButton, { OrDivider } from "@/components/auth/GoogleButton";
import LanguageToggle from "@/components/LanguageToggle";
import { useI18n } from "@/i18n";

export default function Login() {
  const { t } = useI18n();
  const params = useLocalSearchParams<{
    email?: string;
    confirmed?: string;
  }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notConfirmed, setNotConfirmed] = useState(false);

  async function signInWithEmail(email: string, password: string) {
    if (loading) return;

    setLoading(true);
    setErrorMessage(null);
    setNotConfirmed(false);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoading(false);
      console.log("Erro no login:", error.message);
      if (error.code === "email_not_confirmed") {
        setNotConfirmed(true);
        setErrorMessage(t.auth.login.notConfirmed);
      } else {
        setErrorMessage(t.auth.login.wrongCredentials);
      }
      return;
    }

    const route = await getPostLoginRoute();
    setLoading(false);
    router.replace(route);
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row justify-end px-6 pt-14">
          <LanguageToggle />
        </View>
        <View className="flex-1 justify-center px-6 pb-12 pt-6">
          <View className="mb-10">
            <Text className="text-4xl font-bold text-white">
              {t.auth.login.title}
            </Text>
            <Text className="mt-2 text-base text-[#A1A1AA]">
              {t.auth.login.subtitle}
            </Text>
          </View>
          {params.confirmed && (
            <Text className="mb-6 text-sm text-[#A1A1AA]">
              {t.auth.login.maybeConfirmed}
            </Text>
          )}
          <GoogleButton disabled={loading} onError={setErrorMessage} />
          <OrDivider />

          <View>
            <Text className="mb-2 text-sm font-semibold text-white">
              {t.auth.email}
            </Text>
            <TextInput
              value={email}
              placeholder={t.auth.emailPlaceholder}
              placeholderTextColor="#71717A"
              keyboardType="email-address"
              autoCapitalize="none"
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(text) => setEmail(text)}
            />
            <Text className="mb-2 mt-5 text-sm font-semibold text-white">
              {t.auth.password}
            </Text>
            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#71717A"
              secureTextEntry
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(text) => setPassword(text)}
            />
          </View>
          {errorMessage && (
            <Text className="mt-5 text-center text-sm font-semibold text-red-500">
              {errorMessage}
            </Text>
          )}
          {notConfirmed && (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/CheckEmail",
                  params: { email: email.trim() },
                })
              }
              className="mt-2 py-2 active:opacity-70"
            >
              <Text className="text-center text-sm font-bold text-green-500">
                {t.auth.login.resendConfirmation}
              </Text>
            </Pressable>
          )}

          <Pressable
            className={
              loading ?
                "mt-8 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500/60 py-4"
              : "mt-8 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-4 active:opacity-70"
            }
            disabled={loading}
            onPress={() => signInWithEmail(email, password)}
          >
            {loading && <ActivityIndicator size="small" color="#ffffff" />}
            <Text className="text-center text-base font-bold text-white">
              {loading ? t.auth.login.submitting : t.auth.login.submit}
            </Text>
          </Pressable>
          <View className="mt-6 flex-row justify-center">
            <Text className="text-[#A1A1AA]">{t.auth.login.noAccount}</Text>
            <Pressable onPress={() => router.replace("/Register")}>
              <Text className="font-bold text-green-500">
                {" "}
                {t.auth.login.createAccount}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
