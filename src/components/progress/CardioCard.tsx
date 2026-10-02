import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatDay, toIso } from "@/components/progress/BodyWeightCard";
import { CARDIO_ICONS } from "@/components/cardio/cardioIcons";
import LogPastCardioSheet from "@/components/cardio/LogPastCardioSheet";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { todayKey } from "@/lib/bodyWeight";
import {
  CardioEntry,
  deleteCardio,
  fetchCardio,
} from "@/lib/cardio";
import { usePreferences } from "@/lib/preferences";
import { getWeekStart } from "@/utils/weekStats";
import { distanceUnit, metersToDisplay } from "@/utils/units";
import { useI18n } from "@/i18n";

const RECENT_SHOWN = 5;
type Status = "loading" | "error" | "ready";

const formatDuration = (seconds: number, minLabel: string) => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ${minLabel}`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
};

export default function CardioCard() {
  const { t } = useI18n();
  const text = t.progress.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);

  const [entries, setEntries] = useState<CardioEntry[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [logVisible, setLogVisible] = useState(false);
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
      return () => {
        requestId.current++;
      };
    }, [load]),
  );

  const retry = () => {
    setStatus("loading");
    load();
  };

  // Nova key a cada abertura: o formulário começa limpo
  const [logKey, setLogKey] = useState(0);
  const openLog = () => {
    setLogKey((key) => key + 1);
    setLogVisible(true);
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
        <Text className="text-sm text-neutral-500">
          {text.empty} {text.historyHint}
        </Text>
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

      <LogPastCardioSheet
        key={logKey}
        visible={logVisible}
        onClose={() => setLogVisible(false)}
        onSaved={load}
      />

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
