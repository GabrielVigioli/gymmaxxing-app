import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import { router } from "expo-router";

export default function Register() {
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [differentPass, setDifferentPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
        },
      },
    });

    setLoading(false);

    if (error) {
      console.log("Erro no cadastro:", error.message);
      setErrorMessage(error.message);
      return;
    }
    Alert.alert(
      "Account created!",
      "Check your email to confirm your account before logging in.",
      [
        {
          text: "OK",
          onPress: () => router.replace("/Login"),
        },
      ],
    );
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
