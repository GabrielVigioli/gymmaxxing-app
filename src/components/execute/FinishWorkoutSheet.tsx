import { Modal, View, Text, Pressable, ActivityIndicator } from "react-native";
import { formatTime } from "@/utils/formatTime";
import { formatVolume } from "@/utils/units";
import { usePreferences } from "@/lib/preferences";
import { useI18n } from "@/i18n";
import { SessionSuspicion } from "@/utils/suspiciousSession";

type FinishWorkoutSheetProps = {
  visible: boolean;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number;
  remainingSets: number;
  saving: boolean;
  saveFailed: boolean;
  // Treino de teste ou repetido: pede confirmação antes de salvar
  suspicion?: SessionSuspicion | null;
  onFinish: () => void;
  onDiscard: () => void;
  onKeepGoing: () => void;
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-[#0A0A0A] py-4">
      <Text
        className="text-lg font-bold text-white"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="mt-1 text-xs text-neutral-500">{label}</Text>
    </View>
  );
}

export default function FinishWorkoutSheet({
  visible,
  durationSeconds,
  totalSets,
  totalVolume,
  remainingSets,
  saving,
  saveFailed,
  suspicion = null,
  onFinish,
  onDiscard,
  onKeepGoing,
}: FinishWorkoutSheetProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const allDone = remainingSets === 0;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable
          className="flex-1"
          onPress={saving ? undefined : onKeepGoing}
        />

        <View className="rounded-t-3xl border-t border-neutral-800 bg-[#151515] px-5 pb-10 pt-3">
          <View className="mb-5 items-center">
            <View className="h-1 w-10 rounded-full bg-neutral-700" />
          </View>

          <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/15">
            <Text className="text-2xl">{allDone ? "🎉" : "🏁"}</Text>
          </View>

          <Text className="text-2xl font-bold text-white">
            {allDone ?
              t.execute.finishSheet.doneTitle
            : t.execute.finishSheet.earlyTitle}
          </Text>

          {allDone ?
            <Text className="mt-2 text-base text-neutral-400">
              {t.execute.finishSheet.doneText}
            </Text>
          : <View className="mt-3 flex-row items-center rounded-xl bg-amber-500/10 px-3 py-2">
              <Text className="mr-2 text-base">⚠️</Text>
              <Text className="flex-1 text-sm text-amber-300">
                {t.execute.finishSheet.earlyText(remainingSets)}
              </Text>
            </View>
          }

          <View className="mt-5 flex-row gap-3">
            <Stat
              label={t.execute.finishSheet.time}
              value={formatTime(durationSeconds)}
            />
            <Stat label={t.execute.finishSheet.sets} value={String(totalSets)} />
            <Stat
              label={t.execute.finishSheet.volume}
              value={formatVolume(totalVolume, unitSystem)}
            />
          </View>

          {suspicion && (
            <View className="mt-4 flex-row items-center rounded-xl bg-amber-500/10 px-3 py-2">
              <Text className="mr-2 text-base">⚠️</Text>
              <Text className="flex-1 text-sm text-amber-300">
                {t.execute.finishSheet.suspect[suspicion]}
              </Text>
            </View>
          )}

          {saveFailed && (
            <Text className="mt-4 text-center text-sm font-semibold text-red-500">
              {t.execute.finishSheet.saveFailed}
            </Text>
          )}

          <Pressable
            onPress={onFinish}
            disabled={saving}
            className={
              saving ?
                "mt-6 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500/60 py-4"
              : "mt-6 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-4 active:opacity-80"
            }
          >
            {saving && <ActivityIndicator size="small" color="#ffffff" />}
            <Text className="text-center text-lg font-bold text-white">
              {saving ?
                t.common.saving
              : saveFailed ?
                t.common.tryAgain
              : suspicion ? t.execute.finishSheet.suspect.saveAnyway
              : t.execute.finishWorkout}
            </Text>
          </Pressable>

          {suspicion && (
            <Pressable
              onPress={onDiscard}
              disabled={saving}
              className="mt-3 py-2 active:opacity-70"
            >
              <Text className="text-center text-base font-semibold text-red-500">
                {t.execute.finishSheet.suspect.discard}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onKeepGoing}
            disabled={saving}
            className="mt-3 py-2 active:opacity-70"
          >
            <Text className="text-center text-base font-semibold text-neutral-400">
              {allDone ?
                t.execute.finishSheet.notYet
              : t.execute.finishSheet.keepTraining}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
