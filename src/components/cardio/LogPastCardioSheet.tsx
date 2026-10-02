import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cleanDecimal, formatDay, toIso } from "@/components/progress/BodyWeightCard";
import CalendarPicker from "@/components/progress/CalendarPicker";
import { CARDIO_ICONS } from "@/components/cardio/cardioIcons";
import { todayKey } from "@/lib/bodyWeight";
import { CARDIO_KINDS, CardioKind, logCardio } from "@/lib/cardio";
import { usePreferences } from "@/lib/preferences";
import { KM_PER_MILE, displayToMeters, distanceUnit } from "@/utils/units";
import { useI18n } from "@/i18n";

const MAX_MINUTES = 1440;
const MINUTE_STEP = 5;
const QUICK_MINUTES = [15, 30, 45, 60];

const pad = (n: number) => String(n).padStart(2, "0");

// Texto da duração: "45 min" ou "1h 15"
const durationLabel = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}`;

const shiftKey = (key: string, days: number) => {
  const [y, m, d] = key.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + days));
};

function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-neutral-500">
      {children}
    </Text>
  );
}

// Lança uma sessão de cardio que já aconteceu (sem cronômetro nem GPS). Quem usa
// troca a key a cada abertura para o formulário começar limpo
export default function LogPastCardioSheet({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const text = t.progress.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);

  const [kind, setKind] = useState<CardioKind>("run");
  const [minutes, setMinutes] = useState(30);
  const [distance, setDistance] = useState("");
  const [date, setDate] = useState(todayKey());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const today = todayKey();
  const yesterday = shiftKey(today, -1);
  const otherDay = date !== today && date !== yesterday;

  const distanceNumber = Number(distance);
  const distanceValid =
    distance === "" || (Number.isFinite(distanceNumber) && distanceNumber > 0);
  const canSave = minutes >= 1 && distanceValid && date <= today && !saving;

  // Ritmo médio (ou velocidade na bike) a partir do que foi preenchido
  const unitMeters = unitSystem === "imperial" ? KM_PER_MILE * 1000 : 1000;
  const distanceMeters =
    distance !== "" && distanceValid ? displayToMeters(distanceNumber, unitSystem) : 0;
  const average =
    distanceMeters <= 0 ? null
    : kind === "bike" ?
      `${text.avgSpeed} ${((distanceMeters / unitMeters / minutes) * 60).toFixed(1)} ${
        unitSystem === "imperial" ? "mph" : "km/h"
      }`
    : (() => {
        const secondsPerUnit = (minutes * 60) / (distanceMeters / unitMeters);
        if (secondsPerUnit >= 3600) return null;
        const total = Math.round(secondsPerUnit);
        return `${text.avgPace} ${Math.floor(total / 60)}:${pad(total % 60)} /${unit}`;
      })();

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const saved = await logCardio({
      kind,
      durationSeconds: minutes * 60,
      distanceM: distanceMeters > 0 ? Math.round(distanceMeters) : null,
      date,
    });
    setSaving(false);
    if (!saved) {
      setSaveFailed(true);
      return;
    }
    onClose();
    onSaved();
  };

  const dayPill = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      className={
        selected ?
          "flex-1 flex-row items-center justify-center rounded-xl bg-green-500 py-3"
        : "flex-1 flex-row items-center justify-center rounded-xl bg-neutral-800 py-3 active:opacity-70"
      }
    >
      <Text className="text-sm font-semibold text-white" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <Pressable
          onPress={saving ? undefined : onClose}
          className="flex-1 justify-end bg-black/60"
        >
          <Pressable
            onPress={() => {}}
            className="rounded-t-3xl border-t border-neutral-800 bg-[#121212] px-5 pb-8 pt-3"
            style={{ maxHeight: "92%" }}
          >
            <View className="mb-3 h-1 w-10 self-center rounded-full bg-neutral-700" />
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-white">{text.addPast}</Text>
              <Pressable
                onPress={onClose}
                disabled={saving}
                hitSlop={10}
                accessibilityLabel={t.common.close}
                className="h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
              >
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {calendarOpen ?
                <View className="mt-5">
                  <CalendarPicker
                    value={date}
                    onSelect={(picked) => {
                      setDate(picked);
                      setCalendarOpen(false);
                    }}
                  />
                  <Pressable
                    onPress={() => setCalendarOpen(false)}
                    className="mt-4 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
                  >
                    <Text className="text-center text-base font-bold text-white">
                      {t.common.back}
                    </Text>
                  </Pressable>
                </View>
              : <>
                  <SectionLabel>{text.activity}</SectionLabel>
                  <View className="flex-row flex-wrap gap-2">
                    {CARDIO_KINDS.map((k) => (
                      <Pressable
                        key={k}
                        onPress={() => setKind(k)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: k === kind }}
                        className={
                          k === kind ?
                            "w-[23%] items-center rounded-2xl border-2 border-green-500 bg-green-500/15 py-3"
                          : "w-[23%] items-center rounded-2xl border border-neutral-800 bg-[#1a1a1a] py-3 active:opacity-70"
                        }
                      >
                        <Ionicons
                          name={CARDIO_ICONS[k]}
                          size={22}
                          color={k === kind ? "#22c55e" : "#d4d4d4"}
                        />
                        <Text
                          className="mt-1 text-[11px] font-semibold text-neutral-200"
                          numberOfLines={1}
                        >
                          {text.kinds[k]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <SectionLabel>{text.date}</SectionLabel>
                  <View className="flex-row gap-2">
                    {dayPill(t.progress.bodyWeight.today, date === today, () =>
                      setDate(today),
                    )}
                    {dayPill(text.yesterday, date === yesterday, () =>
                      setDate(yesterday),
                    )}
                    {dayPill(
                      otherDay ? formatDay(toIso(date)) : text.otherDay,
                      otherDay,
                      () => setCalendarOpen(true),
                    )}
                  </View>

                  <SectionLabel>{text.duration}</SectionLabel>
                  <View className="flex-row items-center justify-between rounded-2xl bg-[#1a1a1a] p-2">
                    <Pressable
                      onPress={() => setMinutes((m) => Math.max(1, m - MINUTE_STEP))}
                      accessibilityLabel={`− ${MINUTE_STEP} min`}
                      className="h-12 w-12 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                    >
                      <Ionicons name="remove" size={22} color="#fff" />
                    </Pressable>
                    <Text
                      className="text-3xl font-bold text-white"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {durationLabel(minutes)}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setMinutes((m) => Math.min(MAX_MINUTES, m + MINUTE_STEP))
                      }
                      accessibilityLabel={`+ ${MINUTE_STEP} min`}
                      className="h-12 w-12 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                    >
                      <Ionicons name="add" size={22} color="#fff" />
                    </Pressable>
                  </View>
                  <View className="mt-2 flex-row gap-2">
                    {QUICK_MINUTES.map((value) => (
                      <Pressable
                        key={value}
                        onPress={() => setMinutes(value)}
                        className={
                          minutes === value ?
                            "flex-1 items-center rounded-xl border border-green-500 bg-green-500/10 py-2"
                          : "flex-1 items-center rounded-xl border border-neutral-800 py-2 active:opacity-70"
                        }
                      >
                        <Text
                          className={
                            minutes === value ?
                              "text-sm font-semibold text-green-400"
                            : "text-sm font-semibold text-neutral-300"
                          }
                        >
                          {durationLabel(value)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <SectionLabel>{text.distance}</SectionLabel>
                  <View className="flex-row items-center rounded-2xl bg-[#1a1a1a] px-4">
                    <TextInput
                      value={distance}
                      onChangeText={(v) => setDistance(cleanDecimal(v))}
                      keyboardType="decimal-pad"
                      placeholder="0.0"
                      placeholderTextColor="#52525b"
                      accessibilityLabel={`${text.distance} (${unit})`}
                      className="flex-1 py-4 text-2xl font-bold text-white"
                      style={{ minWidth: 0 }}
                      maxLength={6}
                    />
                    <Text className="text-base font-semibold text-neutral-500">{unit}</Text>
                  </View>
                  <Text className="mt-2 h-4 text-xs text-neutral-400">
                    {!distanceValid ? text.distanceInvalid : (average ?? "")}
                  </Text>

                  {saveFailed && (
                    <Text className="mt-3 text-sm text-red-400">
                      {t.progress.bodyWeight.saveFailed}
                    </Text>
                  )}

                  <Pressable
                    onPress={save}
                    disabled={!canSave}
                    className={
                      canSave ?
                        "mt-6 items-center rounded-2xl bg-green-500 py-4 active:opacity-80"
                      : "mt-6 items-center rounded-2xl bg-neutral-800 py-4"
                    }
                  >
                    <Text
                      className={
                        canSave ?
                          "text-lg font-bold text-white"
                        : "text-lg font-bold text-neutral-500"
                      }
                    >
                      {saving ? t.common.saving : t.common.save}
                    </Text>
                  </Pressable>
                </>
              }
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
