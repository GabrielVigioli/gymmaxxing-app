import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { getPostLoginRoute } from "@/lib/profile";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function signInWithEmail(email: string, password: string) {
    if (loading) return;

    setLoading(true);
    setErrorMessage(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      console.log("Erro no login:", error.message);
      setErrorMessage("Wrong email or password. Check them and try again.");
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
        <View className="flex-1 justify-center px-6 py-12">
          <View className="mb-10">
            <Text className="text-4xl font-bold text-white">Welcome back</Text>
            <Text className="mt-2 text-base text-[#A1A1AA]">
              Login to continue tracking your workouts.
            </Text>
          </View>
          <View>
            <Text className="mb-2 text-sm font-semibold text-white">Email</Text>
            <TextInput
              placeholder="you@example.com"
              placeholderTextColor="#71717A"
              keyboardType="email-address"
              autoCapitalize="none"
              className="rounded-2xl bg-[#202020] px-4 py-4 text-white"
              onChangeText={(text) => setEmail(text)}
            />
            <Text className="mb-2 mt-5 text-sm font-semibold text-white">
              Password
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
              {loading ? "Logging in..." : "Login"}
            </Text>
          </Pressable>
          <View className="mt-6 flex-row justify-center">
            <Text className="text-[#A1A1AA]">Don't have an account?</Text>
            <Pressable onPress={() => router.replace("/Register")}>
              <Text className="font-bold text-green-500"> Create account</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
