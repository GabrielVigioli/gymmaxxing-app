import { View, Text, Pressable, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { resendConfirmationEmail } from "@/lib/auth";

// O Supabase aceita um reenvio por minuto para o mesmo email
const RESEND_COOLDOWN_SECONDS = 60;

const steps = [
  "Open the email from Gymmaxxing",
  'Tap "Confirm your mail"',
  "The app opens and signs you in",
];

export default function CheckEmail() {
  const { email = "" } = useLocalSearchParams<{ email?: string }>();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{
    kind: "sent" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = async () => {
    if (sending || cooldown > 0 || !email) return;

    setSending(true);
    setStatus(null);
    const error = await resendConfirmationEmail(email);
    setSending(false);

    if (error) {
      setStatus({
        kind: "error",
        text: "Couldn't send the email. Wait a minute and try again.",
      });
      return;
    }

    setStatus({ kind: "sent", text: "New email sent. Check your inbox." });
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  return (
    <View className="flex-1 bg-[#0A0A0A]">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 justify-center px-6 py-12">
          <View className="items-center">
            <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-green-500/10">
              <Ionicons name="mail-unread-outline" size={44} color="#22c55e" />
            </View>
            <Text className="text-center text-3xl font-bold text-white">
              Check your email
            </Text>
            <Text className="mt-3 text-center text-base leading-6 text-neutral-400">
              We sent a confirmation link to
            </Text>
            <Text className="mt-1 text-center text-base font-bold text-white">
              {email}
            </Text>
          </View>

          <View className="mt-10 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
            {steps.map((step, index) => (
              <View
                key={step}
                className={
                  index === 0 ?
                    "flex-row items-center"
                  : "mt-4 flex-row items-center"
                }
              >
                <View className="mr-4 h-8 w-8 items-center justify-center rounded-full bg-green-500/15">
                  <Text className="font-bold text-green-500">{index + 1}</Text>
                </View>
                <Text className="flex-1 text-base text-neutral-200">
                  {step}
                </Text>
              </View>
            ))}
          </View>

          <Text className="mt-4 text-center text-sm text-neutral-500">
            Can't find it? Check your spam or promotions folder.
          </Text>

          {status && (
            <Text
              className={
                status.kind === "sent" ?
                  "mt-6 text-center text-sm font-semibold text-green-500"
                : "mt-6 text-center text-sm font-semibold text-red-500"
              }
            >
              {status.text}
            </Text>
          )}

          <Pressable
            onPress={resend}
            disabled={sending || cooldown > 0}
            className={
              sending || cooldown > 0 ?
                "mt-8 rounded-2xl border border-neutral-800 py-4"
              : "mt-8 rounded-2xl border border-green-500 bg-green-500/10 py-4 active:opacity-70"
            }
          >
            <Text
              className={
                sending || cooldown > 0 ?
                  "text-center text-base font-bold text-neutral-500"
                : "text-center text-base font-bold text-green-500"
              }
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {sending ?
                "Sending..."
              : cooldown > 0 ?
                `Resend email in ${cooldown}s`
              : "Resend email"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.replace({ pathname: "/Login", params: { email } })
            }
            className="mt-3 rounded-2xl bg-green-500 py-4 active:opacity-80"
          >
            <Text className="text-center text-base font-bold text-white">
              I confirmed, log in
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/Register")}
            className="mt-4 py-2 active:opacity-70"
          >
            <Text className="text-center text-sm font-semibold text-neutral-400">
              Wrong email? Sign up again
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
