import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import {
  BodyWeightEntry,
  deleteBodyWeight,
  logBodyWeight,
  setProfileWeight,
  todayKey,
} from "@/lib/bodyWeight";
import {
  UnitSystem,
  formatWeight,
  fromDisplayWeight,
  kgToLbs,
  toDisplayWeight,
  weightUnit,
} from "@/utils/units";
import { tr, useI18n } from "@/i18n";

type BodyWeightCardProps = {
  entries: BodyWeightEntry[];
  unitSystem: UnitSystem;
  onChanged: () => void;
};

const RECENT_SHOWN = 5;

// Meio-dia local, para a data não voltar um dia por causa do fuso
export const toIso =(date: string) => `${date}T12:00:00`;

export const formatDay =(iso: string) => {
  const date = new Date(iso);
  const { dates, progress } = tr();
  if (iso.startsWith(todayKey())) return progress.bodyWeight.today;
  return dates.dayMonth(
    dates.weekdaysShort[date.getDay()],
    date.getDate(),
    dates.monthsShort[date.getMonth()],
  );
};

export const cleanDecimal =(text: string) => {
  const normalized = text.replace(",", ".").replace(/[^0-9.]/g, "");
  const [whole, ...rest] = normalized.split(".");
  return rest.length > 0 ? `${whole}.${rest.join("")}` : whole;
};

export default function BodyWeightCard({
  entries,
  unitSystem,
  onChanged,
}: BodyWeightCardProps) {
  const { t } = useI18n();
  const [logVisible, setLogVisible] = useState(false);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const latest = entries[entries.length - 1];
  const loggedToday = latest?.date === todayKey();
  const value = Number(text);
  const canSave = text !== "" && Number.isFinite(value) && value > 0;

  const openLog = () => {
    setText(latest ? String(toDisplayWeight(latest.weightKg, unitSystem)) : "");
    setSaveFailed(false);
    setLogVisible(true);
  };

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    const saved = await logBodyWeight(fromDisplayWeight(value, unitSystem));
    setSaving(false);

    if (!saved) {
      setSaveFailed(true);
      return;
    }
    setLogVisible(false);
    onChanged();
  };

  const remove = async (entry: BodyWeightEntry) => {
    if (!(await deleteBodyWeight(entry.id))) return;

    // Apagou o mais recente: o perfil volta para o anterior
    const previous = entries[entries.length - 2];
    if (entry.id === latest?.id && previous) {
      await setProfileWeight(previous.weightKg);
    }
    onChanged();
  };

  const points = entries.map((entry) => ({
    sessionId: entry.id,
    date: toIso(entry.date),
    value: unitSystem === "imperial" ? kgToLbs(entry.weightKg) : entry.weightKg,
  }));

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-lg font-bold text-white">
            {t.progress.bodyWeight.title}
          </Text>
          <Text className="mt-1 text-sm text-neutral-400">
            {loggedToday ?
              t.progress.bodyWeight.loggedToday
            : t.progress.bodyWeight.weighIn}
          </Text>
        </View>
        <Pressable
          onPress={openLog}
          className="flex-row items-center rounded-full bg-green-500 px-4 py-2 active:opacity-80"
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text className="ml-1 text-sm font-bold text-white">
            {loggedToday ?
              t.progress.bodyWeight.update
            : t.progress.bodyWeight.log}
          </Text>
        </Pressable>
      </View>

      {points.length === 0 ?
        <Text className="py-4 text-center text-sm text-neutral-500">
          {t.progress.bodyWeight.empty}
        </Text>
      : <ExerciseProgressChart
          key={`${points.length}-${latest?.id}-${unitSystem}`}
          points={points}
          unit={weightUnit(unitSystem)}
          highlightBest={false}
          formatDate={formatDay}
          countLabel={t.progress.bodyWeight.weighIns}
          singlePointHint={t.progress.bodyWeight.againForTrend}
        />
      }

      {entries.length > 0 && (
        <View className="mt-5 border-t border-neutral-800 pt-4">
          {[...entries]
            .reverse()
            .slice(0, RECENT_SHOWN)
            .map((entry) => (
              <View
                key={entry.id}
                className="flex-row items-center justify-between py-1.5"
              >
                <Text className="text-sm text-neutral-400">
                  {formatDay(toIso(entry.date))}
                </Text>
                <View className="flex-row items-center gap-3">
                  <Text
                    className="text-sm font-semibold text-white"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {formatWeight(entry.weightKg, unitSystem)}
                  </Text>
                  <Pressable
                    onPress={() => remove(entry)}
                    hitSlop={8}
                    className="active:opacity-60"
                  >
                    <Ionicons name="trash-outline" size={16} color="#737373" />
                  </Pressable>
                </View>
              </View>
            ))}
        </View>
      )}

      <Modal visible={logVisible} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
        >
          <Pressable
            onPress={saving ? undefined : () => setLogVisible(false)}
            className="flex-1 items-center justify-center bg-black/60 p-5"
          >
            <Pressable
              onPress={() => {}}
              className="w-full rounded-3xl bg-[#151515] p-6"
            >
              <Text className="text-2xl font-bold text-white">
                {loggedToday ?
                  t.progress.bodyWeight.updateToday
                : t.progress.bodyWeight.logTitle}
              </Text>
              <Text className="mt-1 text-sm text-neutral-400">
                {t.progress.bodyWeight.tip}
              </Text>

              <View className="mt-5 flex-row items-center rounded-2xl border border-neutral-800 bg-[#0A0A0A] px-4">
                <TextInput
                  value={text}
                  onChangeText={(value) => setText(cleanDecimal(value))}
                  keyboardType="decimal-pad"
                  autoFocus
                  placeholder="0"
                  placeholderTextColor="#52525b"
                  className="flex-1 py-4 text-3xl font-bold text-white"
                  style={{ minWidth: 0 }}
                  maxLength={6}
                />
                <Text className="text-lg font-semibold text-neutral-500">
                  {weightUnit(unitSystem)}
                </Text>
              </View>

              {saveFailed && (
                <Text className="mt-3 text-sm text-red-400">
                  {t.progress.bodyWeight.saveFailed}
                </Text>
              )}

              <View className="mt-6 flex-row gap-3">
                <Pressable
                  onPress={() => setLogVisible(false)}
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
                >
                  <Text className="text-center text-base font-bold text-white">
                    {t.common.cancel}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={save}
                  disabled={!canSave || saving}
                  className={
                    canSave && !saving ?
                      "flex-1 rounded-2xl bg-green-500 py-4 active:opacity-80"
                    : "flex-1 rounded-2xl bg-neutral-800 py-4"
                  }
                >
                  <Text
                    className={
                      canSave && !saving ?
                        "text-center text-base font-bold text-white"
                      : "text-center text-base font-bold text-neutral-500"
                    }
                  >
                    {saving ? t.common.saving : t.common.save}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
