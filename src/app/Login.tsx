import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { router } from "expo-router";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  async function signInWithEmail(email: string, password: string) {
    console.log("email:", email);
    console.log("password:", password);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.log("error:", error);
      return;
    }

    console.log("user:", data.user);
    router.replace("/(tabs)/Home");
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
          <Pressable
            className="mt-8 rounded-2xl bg-green-500 py-4 active:opacity-70"
            onPress={() => signInWithEmail(email, password)}
          >
            <Text className="text-center text-base font-bold text-white">
              Login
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
