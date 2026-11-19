import {
  View,
  Text,
  Pressable,
  Switch,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import WeeklyGoalCard from "@/components/profile/WeeklyGoalCard";
import { exerciseLabel, LANGUAGES, useI18n } from "@/i18n";
import { getCurrentUser } from "@/lib/currentUser";
import { getMyPrivacy, setMyPrivacy } from "@/lib/social";
import { exportData, type ExportKind } from "@/lib/dataExport";
import { usePreferences } from "@/lib/preferences";
import { isBodyweight } from "@/data/exercises";
import { isReminderOn, setReminder, type ReminderKind } from "@/lib/reminders";

export default function Settings() {
  const { t, language, setLanguage } = useI18n();
  const [email, setEmail] = useState("");
  const [memberSince, setMemberSince] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState(false);
  const { unitSystem } = usePreferences();
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [exportFailed, setExportFailed] = useState(false);
  const [reminders, setReminders] = useState({ weighIn: false, photo: false });
  const [reminderDenied, setReminderDenied] = useState(false);

  const toggleReminder = async (kind: ReminderKind, value: boolean) => {
    setReminderDenied(false);
    setReminders((prev) => ({ ...prev, [kind]: value }));
    const result = await setReminder(kind, value);
    setReminders((prev) => ({ ...prev, [kind]: result }));
    if (value && !result) setReminderDenied(true);
  };

  // Um export por vez; o erro some na próxima tentativa
  const runExport = async (kind: ExportKind) => {
    setExporting(kind);
    setExportFailed(false);
    try {
      await exportData(kind, {
        t,
        language,
        unitSystem,
        exerciseName: exerciseLabel,
        isBodyweight,
      });
    } catch (error) {
      console.log("Erro ao exportar dados:", error);
      setExportFailed(true);
    } finally {
      setExporting(null);
    }
  };

  const exportOptions: {
    kind: ExportKind;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { kind: "sets", label: t.profile.export.sets, icon: "barbell-outline" },
    { kind: "body", label: t.profile.export.body, icon: "body-outline" },
    { kind: "pdf", label: t.profile.export.pdf, icon: "document-text-outline" },
  ];

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((user) => {
      if (cancelled || !user) return;
      setEmail(user.email ?? "");
      setMemberSince(user.created_at);
    });
    Promise.all([isReminderOn("weighIn"), isReminderOn("photo")]).then(
      ([weighIn, photo]) => {
        if (!cancelled) setReminders({ weighIn, photo });
      },
    );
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
          {(["weighIn", "photo"] as const).map((kind, index) => (
            <View
              key={kind}
              className={`flex-row items-center ${index > 0 ? "mt-4" : ""}`}
            >
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-white">
                  {t.profile.reminders[kind]}
                </Text>
                <Text className="mt-0.5 text-xs text-neutral-400">
                  {t.profile.reminders[`${kind}Hint`]}
                </Text>
              </View>
              <Switch
                value={reminders[kind]}
                onValueChange={(value) => toggleReminder(kind, value)}
                trackColor={{ false: "#404040", true: "#16a34a" }}
                thumbColor="#fff"
              />
            </View>
          ))}
          {reminderDenied && (
            <Text className="mt-2 text-xs font-semibold text-red-500">
              {t.profile.reminders.denied}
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

        <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="flex-row items-center">
            <Ionicons name="download-outline" size={20} color="#a3a3a3" />
            <Text className="ml-2 text-lg font-bold text-white">
              {t.profile.export.title}
            </Text>
          </View>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.profile.export.subtitle}
          </Text>
          {exportOptions.map((option) => (
            <Pressable
              key={option.kind}
              onPress={() => runExport(option.kind)}
              disabled={exporting !== null}
              className={`mb-2 min-h-12 flex-row items-center rounded-xl bg-[#0A0A0A] px-4 py-3 active:opacity-70 ${
                exporting !== null && exporting !== option.kind ? "opacity-50" : ""
              }`}
            >
              <Ionicons name={option.icon} size={18} color="#a3a3a3" />
              <Text className="ml-3 flex-1 text-sm font-semibold text-white">
                {option.label}
              </Text>
              {exporting === option.kind ?
                <ActivityIndicator size="small" color="#22c55e" />
              : <Ionicons name="share-outline" size={18} color="#737373" />}
            </Pressable>
          ))}
          {exportFailed && (
            <Text className="mt-1 text-xs font-semibold text-red-500">
              {t.profile.export.failed}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
