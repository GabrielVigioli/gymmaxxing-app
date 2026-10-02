import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import {
  cleanDecimal,
  formatDay,
  toIso,
} from "@/components/progress/BodyWeightCard";
import CalendarPicker from "@/components/progress/CalendarPicker";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { todayKey } from "@/lib/bodyWeight";
import {
  BodyMeasurementEntry,
  MEASUREMENT_KEYS,
  MeasurementKey,
  MeasurementValues,
  deleteBodyMeasurement,
  fetchBodyMeasurements,
  logBodyMeasurements,
} from "@/lib/bodyMeasurements";
import { usePreferences } from "@/lib/preferences";
import { CM_PER_INCH } from "@/utils/units";
import { useI18n } from "@/i18n";

const RECENT_SHOWN = 5;
const MIN_CM = 5;
const MAX_CM = 300;

const round1 = (value: number) => Math.round(value * 10) / 10;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (text: string) => {
  if (!DATE_PATTERN.test(text) || text > todayKey()) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d;
};

type Status = "loading" | "error" | "ready";
type Fields = Partial<Record<MeasurementKey, string>>;

export default function BodyMeasurementsCard() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const imperial = unitSystem === "imperial";
  const unit = imperial ? "in" : "cm";
  const toDisplay = (cm: number) => round1(imperial ? cm / CM_PER_INCH : cm);

  const [entries, setEntries] = useState<BodyMeasurementEntry[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [selected, setSelected] = useState<MeasurementKey>("waist");
  const [logVisible, setLogVisible] = useState(false);
  const [fields, setFields] = useState<Fields>({});
  // Último valor já enviado de cada medida: preenche o formulário e, se o
  // usuário não mexer, o campo não é salvo de novo
  const [prefill, setPrefill] = useState<Fields>({});
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [toDelete, setToDelete] = useState<BodyMeasurementEntry | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  // Descarta respostas antigas (foco repetido, saída da tela)
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    const result = await fetchBodyMeasurements();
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
      return () => {
        requestId.current++;
      };
    }, [load]),
  );

  const retry = () => {
    setStatus("loading");
    load();
  };

  // Valores digitados, já em cm; só entram os campos preenchidos
  const parsed: MeasurementValues = {};
  let invalid = false;
  for (const key of MEASUREMENT_KEYS) {
    const text = fields[key];
    if (!text || text === prefill[key]) continue;
    const n = Number(text);
    const cm = round1(imperial ? n * CM_PER_INCH : n);
    if (!Number.isFinite(n) || cm < MIN_CM || cm > MAX_CM) invalid = true;
    else parsed[key] = cm;
  }
  const filled = Object.keys(parsed).length;
  const dateValid = isValidDate(date);
  const canSave = filled > 0 && !invalid && dateValid && !saving;
  const rangeText =
    imperial ?
      `${Math.ceil(MIN_CM / CM_PER_INCH)}–${Math.floor(MAX_CM / CM_PER_INCH)} in`
    : `${MIN_CM}–${MAX_CM} cm`;

  // Troca o dia sem digitar; nunca passa de hoje
  const shiftDate = (days: number) => {
    const [y, m, d] = date.split("-").map(Number);
    setDate(todayKey(new Date(y, m - 1, d + days)));
  };

  // Soma ao valor do campo (vazio começa de um valor médio)
  const nudge = (key: MeasurementKey, direction: 1 | -1) => {
    const step = imperial ? 0.2 : 0.5;
    const current = Number(fields[key]);
    const base =
      fields[key] && Number.isFinite(current) ? current
      : imperial ? 20
      : 50;
    const next = Math.max(0, round1(base + direction * step));
    setFields((prev) => ({ ...prev, [key]: String(next) }));
  };

  const openLog = () => {
    const last: Fields = {};
    for (const key of MEASUREMENT_KEYS) {
      const entry = [...entries].reverse().find((e) => e.values[key] != null);
      if (entry) last[key] = String(toDisplay(entry.values[key] as number));
    }
    setPrefill(last);
    setFields(last);
    setCalendarOpen(false);
    setDate(todayKey());
    setSaveFailed(false);
    setLogVisible(true);
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const saved = await logBodyMeasurements(parsed, date);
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
    if (await deleteBodyMeasurement(toDelete.id)) {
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

  const ofSelected = entries.filter((entry) => entry.values[selected] != null);
  const points = ofSelected.map((entry) => ({
    sessionId: entry.id,
    date: toIso(entry.date),
    value: toDisplay(entry.values[selected] as number),
  }));
  const latest = ofSelected[ofSelected.length - 1];
  const label = t.progress.bodyMeasurements.keys[selected];

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-lg font-bold text-white">
            {t.progress.bodyMeasurements.title}
          </Text>
          <Text className="mt-1 text-sm text-neutral-400">
            {t.progress.bodyMeasurements.hint}
          </Text>
        </View>
        {status === "ready" && (
          <Pressable
            onPress={openLog}
            className="flex-row items-center rounded-full bg-green-500 px-4 py-2 active:opacity-80"
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text className="ml-1 text-sm font-bold text-white">
              {t.progress.bodyMeasurements.add}
            </Text>
          </Pressable>
        )}
      </View>

      {status === "loading" ?
        <View className="items-center py-6">
          <ActivityIndicator size="small" color="#22c55e" />
        </View>
      : status === "error" ?
        <Pressable
          onPress={retry}
          className="rounded-2xl border border-red-600/40 bg-red-600/10 p-4 active:opacity-80"
        >
          <Text className="text-base font-bold text-white">
            {t.progress.bodyMeasurements.loadFailed}
          </Text>
          <Text className="mt-1 text-sm text-neutral-400">
            {t.common.loadFailedTap}
          </Text>
        </Pressable>
      : entries.length === 0 ?
        <Text className="py-4 text-center text-sm leading-5 text-neutral-500">
          {t.progress.bodyMeasurements.empty}
        </Text>
      : <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
            className="mb-4"
          >
            {MEASUREMENT_KEYS.map((key) => (
              <Pressable
                key={key}
                onPress={() => setSelected(key)}
                className={
                  key === selected ?
                    "flex-row items-center rounded-full border border-green-500 bg-green-500/10 px-4 py-2"
                  : "flex-row items-center rounded-full border border-neutral-800 bg-[#0A0A0A] px-4 py-2"
                }
              >
                <Text
                  className={
                    key === selected ?
                      "font-semibold text-green-500"
                    : "font-semibold text-neutral-300"
                  }
                >
                  {t.progress.bodyMeasurements.keys[key]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {points.length === 0 ?
            <Text className="py-4 text-center text-sm text-neutral-500">
              {t.progress.bodyMeasurements.noneFor(label)}
            </Text>
          : <ExerciseProgressChart
              key={`${selected}-${points.length}-${latest?.id}-${unitSystem}`}
              points={points}
              unit={unit}
              highlightBest={false}
              neutralChange
              formatDate={formatDay}
              countLabel={t.progress.bodyMeasurements.measurements}
              singlePointHint={t.progress.bodyMeasurements.againForTrend}
            />
          }

          {ofSelected.length > 0 && (
            <View className="mt-5 border-t border-neutral-800 pt-4">
              {[...ofSelected]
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
                        {toDisplay(entry.values[selected] as number)} {unit}
                      </Text>
                      <Pressable
                        onPress={() => setToDelete(entry)}
                        hitSlop={14}
                        accessibilityLabel={t.common.delete}
                        className="active:opacity-60"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#737373"
                        />
                      </Pressable>
                    </View>
                  </View>
                ))}
            </View>
          )}
        </>
      }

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
              style={{ maxHeight: "90%" }}
            >
              <Text className="text-2xl font-bold text-white">
                {t.progress.bodyMeasurements.logTitle}
              </Text>
              <Text className="mt-1 text-sm text-neutral-400">
                {t.progress.bodyMeasurements.tip}
              </Text>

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
                  <ScrollView
                    className="mt-4"
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    <View className="mb-3 flex-row items-center justify-between">
                      <Text className="text-base text-neutral-300">
                        {t.progress.bodyMeasurements.date}
                      </Text>
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => shiftDate(-1)}
                          hitSlop={8}
                          className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                        >
                          <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#fff"
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => setCalendarOpen(true)}
                          hitSlop={6}
                          className="w-36 flex-row items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-[#0A0A0A] py-3 active:opacity-70"
                        >
                          <Ionicons
                            name="calendar-outline"
                            size={16}
                            color="#a3a3a3"
                          />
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
                          <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#fff"
                          />
                        </Pressable>
                      </View>
                    </View>

                    {MEASUREMENT_KEYS.map((key) => (
                      <View
                        key={key}
                        className="mb-3 flex-row items-center justify-between"
                      >
                        <Text className="text-base text-neutral-300">
                          {t.progress.bodyMeasurements.keys[key]}
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <Pressable
                            onPress={() => nudge(key, -1)}
                            hitSlop={6}
                            className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                          >
                            <Ionicons name="remove" size={20} color="#fff" />
                          </Pressable>
                          <View className="w-36 flex-row items-center rounded-xl border border-neutral-800 bg-[#0A0A0A] px-3">
                            <TextInput
                              value={fields[key] ?? ""}
                              onChangeText={(text) =>
                                setFields((prev) => ({
                                  ...prev,
                                  [key]: cleanDecimal(text),
                                }))
                              }
                              keyboardType="decimal-pad"
                              placeholder="–"
                              placeholderTextColor="#52525b"
                              accessibilityLabel={`${t.progress.bodyMeasurements.keys[key]} (${unit})`}
                              className="flex-1 py-3 text-right text-base font-semibold text-white"
                              style={{ minWidth: 0 }}
                              maxLength={6}
                            />
                            <Text className="ml-2 text-sm font-semibold text-neutral-500">
                              {unit}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => nudge(key, 1)}
                            hitSlop={6}
                            className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                          >
                            <Ionicons name="add" size={20} color="#fff" />
                          </Pressable>
                        </View>
                      </View>
                    ))}
                  </ScrollView>

                  {(invalid || !dateValid) && (
                    <Text className="mt-2 text-sm text-red-400">
                      {!dateValid ?
                        t.progress.bodyMeasurements.dateInvalid
                      : t.progress.bodyMeasurements.rangeInvalid(rangeText)}
                    </Text>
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
        title={
          deleteFailed ?
            t.progress.bodyMeasurements.deleteFailedTitle
          : t.progress.bodyMeasurements.deleteTitle
        }
        message={
          deleteFailed ?
            t.common.connectionError
          : t.progress.bodyMeasurements.deleteMessage(
              toDelete ? formatDay(toIso(toDelete.date)) : "",
            )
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
