import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import { router } from "expo-router";
import { authRedirectUrl } from "@/lib/auth";
import { getPostLoginRoute } from "@/lib/profile";
import GoogleButton, { OrDivider } from "@/components/auth/GoogleButton";

export default function Register() {
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [differentPass, setDifferentPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);

  async function signUpNewUser(
    email: string,
    password: string,
    confirmPass: string,
    name: string,
  ) {
    if (loading) return;
    if (password !== confirmPass) {
      setDifferentPass(true);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setAccountExists(false);

    const trimmedEmail = email.trim();
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          name: name,
        },
        // O link do email abre o app e já entra na conta
        emailRedirectTo: authRedirectUrl,
      },
    });

    if (error) {
      setLoading(false);
      console.log("Erro no cadastro:", error.message);
      setErrorMessage(error.message);
      return;
    }

    // Email que já tem conta: o Supabase responde sem erro e sem enviar
    // email, com um usuário sem identidades
    if (data.user && data.user.identities?.length === 0) {
      setLoading(false);
      setAccountExists(true);
      return;
    }

    // Com a confirmação de email desligada a conta já vem logada
    if (data.session) {
      const route = await getPostLoginRoute();
      setLoading(false);
      router.replace(route);
      return;
    }

    setLoading(false);
    router.replace({ pathname: "/CheckEmail", params: { email: trimmedEmail } });
  }
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1 justify-center px-6 py-12">
          <View className="mb-10">
            <Text className="text-4xl font-bold text-white">
              Create account
            </Text>

            <Text className="mt-2 text-base text-[#A1A1AA]">
              Create your account to start tracking your workouts.
            </Text>
          </View>

          <GoogleButton disabled={loading} onError={setErrorMessage} />
          <OrDivider />

          <View>
            <Text className="mb-2 text-sm font-semibold text-white">Name</Text>

            <TextInput
              placeholder="Your name"
              placeholderTextColor="#71717A"
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(name) => setName(name)}
            />

            <Text className="mb-2 mt-5 text-sm font-semibold text-white">
              Email
            </Text>

            <TextInput
              placeholder="you@example.com"
              placeholderTextColor="#71717A"
              keyboardType="email-address"
              autoCapitalize="none"
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(email) => setEmail(email)}
            />

            <Text className="mb-2 mt-5 text-sm font-semibold text-white">
              Password
            </Text>

            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#71717A"
              secureTextEntry
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(password) => setPassword(password)}
            />

            <Text className="mb-2 mt-5 text-sm font-semibold text-white">
              Confirm password
            </Text>
            {differentPass && (
              <Text className=" text-center pt-5 text-sm mb-2 font-semibold text-red-600">
                Passwords don't match
              </Text>
            )}

            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#71717A"
              secureTextEntry
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(password1) => {
                setConfirmPassword(password1);
                setDifferentPass(false);
              }}
            />
          </View>

          {accountExists && (
            <View className="mt-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
              <Text className="text-center text-sm font-semibold text-white">
                This email already has an account.
              </Text>
              <Text className="mt-1 text-center text-sm text-neutral-400">
                Log in with your password, or use Continue with Google if you
                signed up with it.
              </Text>
              <Pressable
                onPress={() =>
                  router.replace({
                    pathname: "/Login",
                    params: { email: email.trim() },
                  })
                }
                className="mt-3 py-1 active:opacity-70"
              >
                <Text className="text-center text-sm font-bold text-green-500">
                  Go to login
                </Text>
              </Pressable>
            </View>
          )}

          {errorMessage && (
            <Text className="mt-5 text-center text-sm font-semibold text-red-500">
              {errorMessage}
            </Text>
          )}

          <Pressable
            className={
              loading ?
                "mt-8 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500/60 py-4"
              : "mt-8 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-4 active:opacity-70"
            }
            disabled={loading}
            onPress={() => {
              signUpNewUser(email, password, confirmPassword, name);
            }}
          >
            {loading && <ActivityIndicator size="small" color="#ffffff" />}
            <Text className="text-center text-base font-bold text-white">
              {loading ? "Creating account..." : "Create Account"}
            </Text>
          </Pressable>

          <View className="mt-6 flex-row justify-center">
            <Text className="text-[#A1A1AA]">Already have an account? </Text>

            <Pressable
              onPress={() => {
                router.replace("/Login");
              }}
            >
              <Text className="font-bold text-green-500">Login</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
