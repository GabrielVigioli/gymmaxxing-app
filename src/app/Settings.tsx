import { View, Text, Pressable, Switch, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import WeeklyGoalCard from "@/components/profile/WeeklyGoalCard";
import { LANGUAGES, useI18n } from "@/i18n";
import { getCurrentUser } from "@/lib/currentUser";
import { getMyPrivacy, setMyPrivacy } from "@/lib/social";

export default function Settings() {
  const { t, language, setLanguage } = useI18n();
  const [email, setEmail] = useState("");
  const [memberSince, setMemberSince] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((user) => {
      if (cancelled || !user) return;
      setEmail(user.email ?? "");
      setMemberSince(user.created_at);
    });
    // Sem rede, o switch só fica no padrão
    getMyPrivacy()
      .then((value) => {
        if (!cancelled) setIsPrivate(value);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-10">
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">
          {t.profile.settings.title}
        </Text>
        {email !== "" && (
          <Text className="mt-2 text-sm text-neutral-400">{email}</Text>
        )}
        {memberSince !== "" && (
          <Text className="mt-1 text-xs text-neutral-500">
            {t.profile.memberSince(
              t.profile.monthYear(
                t.dates.months[new Date(memberSince).getMonth()],
                new Date(memberSince).getFullYear(),
              ),
            )}
          </Text>
        )}

        <View className="mt-2">
          <WeeklyGoalCard />
        </View>

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-white">
                {t.social.privateTitle}
              </Text>
              <Text className="mt-0.5 text-xs text-neutral-400">
                {t.social.privateHint}
              </Text>
            </View>
            <Switch
              value={isPrivate}
              disabled={savingPrivacy}
              onValueChange={async (value) => {
                setIsPrivate(value);
                setPrivacyError(false);
                setSavingPrivacy(true);
                if (!(await setMyPrivacy(value))) {
                  setIsPrivate(!value);
                  setPrivacyError(true);
                }
                setSavingPrivacy(false);
              }}
              trackColor={{ false: "#404040", true: "#16a34a" }}
              thumbColor="#fff"
            />
          </View>
          {privacyError && (
            <Text className="mt-2 text-xs font-semibold text-red-500">
              {t.social.privateSaveFailed}
            </Text>
          )}
        </View>

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <Ionicons name="language" size={20} color="#a3a3a3" />
            <Text className="ml-2 text-lg font-bold text-white">
              {t.profile.language.title}
            </Text>
          </View>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.profile.language.subtitle}
          </Text>
          <View className="flex-row rounded-xl bg-[#0A0A0A] p-1">
            {LANGUAGES.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setLanguage(option.value)}
                className={
                  language === option.value ?
                    "flex-1 rounded-lg bg-neutral-800 py-2.5"
                  : "flex-1 rounded-lg py-2.5"
                }
              >
                <Text
                  className={
                    language === option.value ?
                      "text-center text-sm font-semibold text-white"
                    : "text-center text-sm font-semibold text-neutral-500"
                  }
                >
                  {option.flag} {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
