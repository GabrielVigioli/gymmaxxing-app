import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { cleanDecimal, formatDay, toIso } from "@/components/progress/BodyWeightCard";
import CalendarPicker from "@/components/progress/CalendarPicker";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { todayKey } from "@/lib/bodyWeight";
import {
  CARDIO_KINDS,
  CardioEntry,
  CardioKind,
  deleteCardio,
  fetchCardio,
  logCardio,
} from "@/lib/cardio";
import { loadActiveCardio } from "@/lib/activeCardio";
import { usePreferences } from "@/lib/preferences";
import { getWeekStart } from "@/utils/weekStats";
import { displayToMeters, distanceUnit, metersToDisplay } from "@/utils/units";
import { useI18n } from "@/i18n";

const RECENT_SHOWN = 5;
const MAX_MINUTES = 1440;
export const CARDIO_ICONS: Record<CardioKind, keyof typeof Ionicons.glyphMap> = {
  run: "walk",
  walk: "footsteps",
  bike: "bicycle",
  row: "boat",
  elliptical: "sync",
  swim: "water",
  other: "pulse",
};

type Status = "loading" | "error" | "ready";

const formatDuration = (seconds: number, minLabel: string) => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ${minLabel}`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
};

function RoundButton({
  icon,
  onPress,
}: {
  icon: "add" | "remove";
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
    >
      <Ionicons name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

export default function CardioCard() {
  const { t } = useI18n();
  const text = t.progress.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);

  const [entries, setEntries] = useState<CardioEntry[]>([]);
  const [inProgress, setInProgress] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [logVisible, setLogVisible] = useState(false);
  const [kind, setKind] = useState<CardioKind>("run");
  const [minutes, setMinutes] = useState("30");
  const [distance, setDistance] = useState("");
  const [date, setDate] = useState(todayKey());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [toDelete, setToDelete] = useState<CardioEntry | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  // Descarta respostas antigas (foco repetido, saída da tela)
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    const result = await fetchCardio();
    if (id !== requestId.current) return;
    if (result) {
      setEntries(result);
      setStatus("ready");
    } else {
      setStatus((prev) => (prev === "ready" ? prev : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      loadActiveCardio().then((saved) => setInProgress(saved !== null));
      return () => {
        requestId.current++;
      };
    }, [load]),
  );

  const retry = () => {
    setStatus("loading");
    load();
  };

  const minutesNumber = Number(minutes);
  const distanceNumber = Number(distance);
  const minutesValid =
    Number.isFinite(minutesNumber) &&
    minutesNumber >= 1 &&
    minutesNumber <= MAX_MINUTES;
  const distanceValid = distance === "" || (Number.isFinite(distanceNumber) && distanceNumber > 0);
  const dateValid = date <= todayKey();
  const canSave = minutesValid && distanceValid && dateValid && !saving;

  const nudge = (direction: 1 | -1) => {
    const base = minutesValid ? minutesNumber : 30;
    const next = Math.min(MAX_MINUTES, Math.max(1, base + direction * 5));
    setMinutes(String(next));
  };

  const shiftDate = (days: number) => {
    const [y, m, d] = date.split("-").map(Number);
    setDate(todayKey(new Date(y, m - 1, d + days)));
  };

  const openLog = () => {
    setKind("run");
    setMinutes("30");
    setDistance("");
    setDate(todayKey());
    setCalendarOpen(false);
    setSaveFailed(false);
    setLogVisible(true);
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const meters =
      distance === "" ? null : Math.round(displayToMeters(distanceNumber, unitSystem));
    const saved = await logCardio({
      kind,
      durationSeconds: Math.round(minutesNumber) * 60,
      distanceM: meters,
      date,
    });
    setSaving(false);
    if (!saved) {
      setSaveFailed(true);
      return;
    }
    setLogVisible(false);
    load();
  };

  const remove = async () => {
    if (!toDelete) return;
    if (await deleteCardio(toDelete.id)) {
      setToDelete(null);
      setDeleteFailed(false);
      load();
    } else {
      setDeleteFailed(true);
    }
  };

  const closeDelete = () => {
    setToDelete(null);
    setDeleteFailed(false);
  };

  const weekStart = todayKey(getWeekStart(new Date()));
  const thisWeek = entries.filter((entry) => entry.date >= weekStart);
  const weekSeconds = thisWeek.reduce((sum, e) => sum + e.durationSeconds, 0);
  const weekMeters = thisWeek.reduce((sum, e) => sum + (e.distanceM ?? 0), 0);

  const describe = (entry: CardioEntry) =>
    [
      formatDuration(entry.durationSeconds, text.min),
      entry.distanceM != null ?
        `${metersToDisplay(entry.distanceM, unitSystem)} ${unit}`
      : null,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-lg font-bold text-white">{text.title}</Text>
          <Text className="mt-1 text-sm text-neutral-400">{text.hint}</Text>
        </View>
        <Pressable
          onPress={() => router.push("/RecordCardio")}
          className="rounded-xl bg-green-500 px-4 py-2.5 active:opacity-80"
        >
          <Text className="text-sm font-bold text-white">
            {inProgress ? text.continueSession : text.start}
          </Text>
        </Pressable>
      </View>

      {status === "loading" ?
        <ActivityIndicator color="#a3a3a3" />
      : status === "error" ?
        <Pressable onPress={retry} className="active:opacity-70">
          <Text className="text-sm text-red-400">{text.loadFailed}</Text>
          <Text className="mt-1 text-sm font-semibold text-neutral-300">
            {t.common.tryAgain}
          </Text>
        </Pressable>
      : entries.length === 0 ?
        <Text className="text-sm text-neutral-500">{text.empty}</Text>
      : <>
          <View className="flex-row items-baseline gap-3">
            <Text className="text-sm text-neutral-500">{text.thisWeek}</Text>
            <Text
              className="text-2xl font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatDuration(weekSeconds, text.min)}
            </Text>
            {weekMeters > 0 && (
              <Text className="text-base font-semibold text-neutral-300">
                {metersToDisplay(weekMeters, unitSystem)} {unit}
              </Text>
            )}
          </View>

          <View className="mt-4 border-t border-neutral-800 pt-2">
            {entries.slice(0, RECENT_SHOWN).map((entry) => (
              <View key={entry.id} className="flex-row items-center py-2">
                <Ionicons name={CARDIO_ICONS[entry.kind]} size={18} color="#a3a3a3" />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-semibold text-white">
                    {text.kinds[entry.kind]}
                  </Text>
                  <Text className="text-sm text-neutral-400">
                    {formatDay(toIso(entry.date))} · {describe(entry)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setToDelete(entry)}
                  hitSlop={10}
                  accessibilityLabel={t.common.delete}
                  className="p-2 active:opacity-60"
                >
                  <Ionicons name="trash-outline" size={18} color="#737373" />
                </Pressable>
              </View>
            ))}
          </View>
        </>
      }

      <Pressable onPress={openLog} className="mt-4 self-start active:opacity-70">
        <Text className="text-sm font-semibold text-neutral-400">{text.addPast}</Text>
      </Pressable>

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
              <Text className="text-2xl font-bold text-white">{text.addPast}</Text>

              {calendarOpen ?
                <View className="mt-4">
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
                  <View className="mt-4 flex-row flex-wrap gap-2">
                    {CARDIO_KINDS.map((k) => (
                      <Pressable
                        key={k}
                        onPress={() => setKind(k)}
                        className={
                          k === kind ?
                            "flex-row items-center rounded-xl bg-green-500 px-3 py-2"
                          : "flex-row items-center rounded-xl bg-neutral-800 px-3 py-2"
                        }
                      >
                        <Ionicons name={CARDIO_ICONS[k]} size={16} color="#fff" />
                        <Text className="ml-1.5 text-sm font-semibold text-white">
                          {text.kinds[k]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <View className="mt-4 flex-row items-center justify-between">
                    <Text className="text-base text-neutral-300">{text.minutes}</Text>
                    <View className="flex-row items-center gap-2">
                      <RoundButton icon="remove" onPress={() => nudge(-1)} />
                      <View className="w-28 rounded-xl border border-neutral-800 bg-[#0A0A0A] px-3">
                        <TextInput
                          value={minutes}
                          onChangeText={(v) => setMinutes(v.replace(/[^0-9]/g, ""))}
                          keyboardType="number-pad"
                          accessibilityLabel={text.minutes}
                          className="py-3 text-center text-base font-semibold text-white"
                          maxLength={4}
                        />
                      </View>
                      <RoundButton icon="add" onPress={() => nudge(1)} />
                    </View>
                  </View>

                  <View className="mt-3 flex-row items-center justify-between">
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
                      <Text className="ml-2 text-sm font-semibold text-neutral-500">
                        {unit}
                      </Text>
                    </View>
                  </View>

                  <View className="mt-3 flex-row items-center justify-between">
                    <Text className="text-base text-neutral-300">{text.date}</Text>
                    <View className="flex-row items-center gap-2">
                      <RoundButton icon="remove" onPress={() => shiftDate(-1)} />
                      <Pressable
                        onPress={() => setCalendarOpen(true)}
                        hitSlop={6}
                        className="w-28 flex-row items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-[#0A0A0A] py-3 active:opacity-70"
                      >
                        <Ionicons name="calendar-outline" size={16} color="#a3a3a3" />
                        <Text className="text-base font-semibold text-white">
                          {formatDay(toIso(date))}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => shiftDate(1)}
                        disabled={date >= todayKey()}
                        hitSlop={8}
                        className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70 disabled:opacity-30"
                      >
                        <Ionicons name="add" size={20} color="#fff" />
                      </Pressable>
                    </View>
                  </View>

                  {(!minutesValid || !distanceValid) && (
                    <Text className="mt-2 text-sm text-red-400">{text.invalid}</Text>
                  )}
                  {saveFailed && (
                    <Text className="mt-2 text-sm text-red-400">
                      {t.progress.bodyWeight.saveFailed}
                    </Text>
                  )}

                  <View className="mt-5 flex-row gap-3">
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
                      disabled={!canSave}
                      className={
                        canSave ?
                          "flex-1 rounded-2xl bg-green-500 py-4 active:opacity-80"
                        : "flex-1 rounded-2xl bg-neutral-800 py-4"
                      }
                    >
                      <Text
                        className={
                          canSave ?
                            "text-center text-base font-bold text-white"
                          : "text-center text-base font-bold text-neutral-500"
                        }
                      >
                        {saving ? t.common.saving : t.common.save}
                      </Text>
                    </Pressable>
                  </View>
                </>
              }
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={toDelete !== null}
        title={deleteFailed ? text.deleteFailedTitle : text.deleteTitle}
        message={
          deleteFailed ? t.common.connectionError
          : toDelete ?
            text.deleteMessage(
              `${text.kinds[toDelete.kind]} · ${formatDay(toIso(toDelete.date))}`,
            )
          : ""
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={remove}
        onCancel={closeDelete}
      />
    </View>
  );
}
