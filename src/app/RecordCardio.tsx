import { useEffect, useState } from "react";
import { View, Text, Pressable, TextInput, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useKeepAwake } from "expo-keep-awake";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { cleanDecimal } from "@/components/progress/BodyWeightCard";
import { CARDIO_KINDS, CardioKind, logCardio } from "@/lib/cardio";
import {
  ActiveCardio,
  clearActiveCardio,
  elapsedMs,
  loadActiveCardio,
  pauseActiveCardio,
  resumeActiveCardio,
  saveActiveCardio,
  startActiveCardio,
} from "@/lib/activeCardio";
import { CARDIO_ICONS } from "@/components/progress/CardioCard";
import { usePreferences } from "@/lib/preferences";
import { displayToMeters, distanceUnit } from "@/utils/units";
import { useI18n } from "@/i18n";

const pad = (n: number) => String(n).padStart(2, "0");

const formatClock = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

type Phase = "loading" | "pick" | "running" | "finishing";

// Grava uma sessão de cardio com cronômetro, como o ExecuteWorkout faz com o treino
export default function RecordCardio() {
  useKeepAwake();
  const { t } = useI18n();
  const text = t.progress.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);

  const [phase, setPhase] = useState<Phase>("loading");
  const [active, setActive] = useState<ActiveCardio | null>(null);
  const [kind, setKind] = useState<CardioKind>("run");
  const [now, setNow] = useState(Date.now());
  const [distance, setDistance] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [discardVisible, setDiscardVisible] = useState(false);

  useEffect(() => {
    loadActiveCardio().then((saved) => {
      if (saved) {
        setActive(saved);
        setKind(saved.kind);
        setPhase("running");
      } else {
        setPhase("pick");
      }
    });
  }, []);

  // Só redesenha o relógio; o tempo real vem dos timestamps
  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase]);

  const update = (next: ActiveCardio) => {
    setActive(next);
    saveActiveCardio(next);
  };

  const start = () => {
    const next = startActiveCardio(kind);
    update(next);
    setNow(Date.now());
    setPhase("running");
  };

  const togglePause = () => {
    if (!active) return;
    update(active.runningSince ? pauseActiveCardio(active) : resumeActiveCardio(active));
    setNow(Date.now());
  };

  const finish = () => {
    if (!active) return;
    update(active.runningSince ? pauseActiveCardio(active) : active);
    setPhase("finishing");
  };

  const keepGoing = () => {
    if (!active) return;
    update(resumeActiveCardio(active));
    setNow(Date.now());
    setPhase("running");
  };

  const discard = async () => {
    await clearActiveCardio();
    router.back();
  };

  const elapsed = active ? elapsedMs(active, now) : 0;
  const seconds = Math.round(elapsed / 1000);
  const distanceNumber = Number(distance);
  const distanceValid = distance === "" || (Number.isFinite(distanceNumber) && distanceNumber > 0);
  const canSave = seconds >= 60 && distanceValid && !saving;

  const save = async () => {
    if (!active || !canSave) return;
    setSaving(true);
    const saved = await logCardio({
      id: active.id,
      kind: active.kind,
      durationSeconds: seconds,
      distanceM:
        distance === "" ? null : Math.round(displayToMeters(distanceNumber, unitSystem)),
      startedAt: active.startedAt,
    });
    setSaving(false);
    if (!saved) {
      // A sessão continua guardada no aparelho; dá para tentar de novo
      setSaveFailed(true);
      return;
    }
    await clearActiveCardio();
    router.back();
  };

  if (phase === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <ActivityIndicator color="#a3a3a3" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0A0A0A] px-5 pb-8 pt-16">
      {phase === "pick" && (
        <>
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">✕</Text>
          </Pressable>
          <Text className="mt-8 text-3xl font-bold text-white">{text.title}</Text>
          <Text className="mt-2 text-base text-neutral-400">{text.pickKind}</Text>
          <View className="mt-6 flex-row flex-wrap gap-3">
            {CARDIO_KINDS.map((k) => (
              <Pressable
                key={k}
                onPress={() => setKind(k)}
                className={
                  k === kind ?
                    "w-[47%] flex-row items-center rounded-2xl border-2 border-green-500 bg-green-500/15 px-4 py-4"
                  : "w-[47%] flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-4"
                }
              >
                <Ionicons name={CARDIO_ICONS[k]} size={22} color="#fff" />
                <Text className="ml-3 text-base font-semibold text-white">
                  {text.kinds[k]}
                </Text>
              </Pressable>
            ))}
          </View>
          <View className="flex-1" />
          <Pressable
            onPress={start}
            className="items-center rounded-2xl bg-green-500 py-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">{text.start}</Text>
          </Pressable>
        </>
      )}

      {phase === "running" && active && (
        <>
          <View className="flex-row items-center">
            <Ionicons name={CARDIO_ICONS[active.kind]} size={22} color="#a3a3a3" />
            <Text className="ml-2 text-lg font-semibold text-neutral-300">
              {text.kinds[active.kind]}
            </Text>
          </View>
          <View className="flex-1 items-center justify-center">
            <Text
              className="text-7xl font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatClock(elapsed)}
            </Text>
            <Text className="mt-3 h-6 text-base font-semibold text-amber-400">
              {active.runningSince ? "" : text.paused}
            </Text>
          </View>
          <Pressable
            onPress={togglePause}
            className="items-center rounded-2xl bg-neutral-800 py-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">
              {active.runningSince ? text.pause : text.resume}
            </Text>
          </Pressable>
          <Pressable
            onPress={finish}
            className="mt-3 items-center rounded-2xl bg-green-500 py-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">{text.finish}</Text>
          </Pressable>
        </>
      )}

      {phase === "finishing" && active && (
        <>
          <Text className="mt-8 text-3xl font-bold text-white">{text.finishTitle}</Text>
          <View className="mt-6 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
            <Text className="text-sm text-neutral-500">
              {text.kinds[active.kind]} · {text.total}
            </Text>
            <Text
              className="mt-1 text-4xl font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatClock(elapsed)}
            </Text>
            <View className="mt-5 flex-row items-center justify-between">
              <Text className="mr-3 flex-1 text-base text-neutral-300">
                {text.distance}
              </Text>
              <View className="w-36 flex-row items-center rounded-xl border border-neutral-800 bg-[#0A0A0A] px-3">
                <TextInput
                  value={distance}
                  onChangeText={(v) => setDistance(cleanDecimal(v))}
                  keyboardType="decimal-pad"
                  placeholder="–"
                  placeholderTextColor="#52525b"
                  accessibilityLabel={`${text.distance} (${unit})`}
                  className="flex-1 py-3 text-right text-base font-semibold text-white"
                  style={{ minWidth: 0 }}
                  maxLength={6}
                />
                <Text className="ml-2 text-sm font-semibold text-neutral-500">{unit}</Text>
              </View>
            </View>
          </View>
          {seconds < 60 && (
            <Text className="mt-3 text-sm text-red-400">{text.tooShort}</Text>
          )}
          {!distanceValid && (
            <Text className="mt-3 text-sm text-red-400">{text.invalid}</Text>
          )}
          {saveFailed && (
            <Text className="mt-3 text-sm text-red-400">
              {t.progress.bodyWeight.saveFailed}
            </Text>
          )}
          <View className="flex-1" />
          <Pressable
            onPress={save}
            disabled={!canSave}
            className={
              canSave ?
                "items-center rounded-2xl bg-green-500 py-5 active:opacity-80"
              : "items-center rounded-2xl bg-neutral-800 py-5"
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
          <View className="mt-3 flex-row gap-3">
            <Pressable
              onPress={keepGoing}
              disabled={saving}
              className="flex-1 items-center rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-base font-bold text-white">{text.keepGoing}</Text>
            </Pressable>
            <Pressable
              onPress={() => setDiscardVisible(true)}
              disabled={saving}
              className="flex-1 items-center rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-base font-bold text-red-400">{text.discard}</Text>
            </Pressable>
          </View>
        </>
      )}

      <ConfirmDialog
        visible={discardVisible}
        title={text.discardTitle}
        message={text.discardMessage}
        confirmLabel={text.discard}
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={discard}
        onCancel={() => setDiscardVisible(false)}
      />
    </View>
  );
}
