import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
  // Texto no lugar do erro padrão de salvar
  failedMessage?: string;
  // Treino de teste ou repetido: pede confirmação antes de salvar
  suspicion?: SessionSuspicion | null;
  // Como a pessoa estava no dia (1..5) e nota geral: vão para o coach
  feeling: number | null;
  onFeeling: (feeling: number | null) => void;
  notes: string;
  onNotes: (notes: string) => void;
  // Treino livre: nome do treino e se vira um treino salvo para repetir
  free?: {
    name: string;
    onName: (name: string) => void;
    saveTemplate: boolean;
    onSaveTemplate: (save: boolean) => void;
  } | null;
  onFinish: () => void;
  onDiscard: () => void;
  onKeepGoing: () => void;
};

const FEELINGS = [1, 2, 3, 4, 5] as const;
const FEELING_EMOJI = ["", "😫", "😴", "😐", "🙂", "🔥"];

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
  failedMessage,
  suspicion = null,
  feeling,
  onFeeling,
  notes,
  onNotes,
  free = null,
  onFinish,
  onDiscard,
  onKeepGoing,
}: FinishWorkoutSheetProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const allDone = remainingSets === 0;
  const text = t.execute.finishSheet;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      {/* Android edge-to-edge não redimensiona a janela: o teclado cobriria a nota */}
      <KeyboardAvoidingView
        behavior="padding"
        className="flex-1 justify-end bg-black/60"
      >
        <Pressable
          className="flex-1"
          onPress={saving ? undefined : onKeepGoing}
        />

        <ScrollView
          className="max-h-[90%] grow-0 rounded-t-3xl border-t border-neutral-800 bg-[#151515]"
          contentContainerClassName="px-5 pb-10 pt-3"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-5 items-center">
            <View className="h-1 w-10 rounded-full bg-neutral-700" />
          </View>

          <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/15">
            <Text className="text-2xl">{allDone ? "🎉" : "🏁"}</Text>
          </View>

          <Text className="text-2xl font-bold text-white">
            {allDone ?
              text.doneTitle
            : text.earlyTitle}
          </Text>

          {allDone ?
            <Text className="mt-2 text-base text-neutral-400">
              {text.doneText}
            </Text>
          : <View className="mt-3 flex-row items-center rounded-xl bg-amber-500/10 px-3 py-2">
              <Text className="mr-2 text-base">⚠️</Text>
              <Text className="flex-1 text-sm text-amber-300">
                {text.earlyText(remainingSets)}
              </Text>
            </View>
          }

          <View className="mt-5 flex-row gap-3">
            <Stat
              label={text.time}
              value={formatTime(durationSeconds)}
            />
            <Stat label={text.sets} value={String(totalSets)} />
            <Stat
              label={text.volume}
              value={formatVolume(totalVolume, unitSystem)}
            />
          </View>

          {free && (
            <View className="mt-5">
              <Text className="mb-2 text-sm font-semibold text-neutral-300">
                {text.free.nameLabel}
              </Text>
              <TextInput
                value={free.name}
                onChangeText={free.onName}
                placeholder={t.execute.free.name}
                placeholderTextColor="#737373"
                accessibilityLabel={text.free.nameLabel}
                maxLength={60}
                className="rounded-2xl border border-neutral-800 bg-[#0A0A0A] px-4 py-3 text-base text-white"
              />
              <Pressable
                onPress={() => free.onSaveTemplate(!free.saveTemplate)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: free.saveTemplate }}
                className="mt-3 flex-row items-center active:opacity-70"
              >
                <Ionicons
                  name={free.saveTemplate ? "checkbox" : "square-outline"}
                  size={22}
                  color={free.saveTemplate ? "#22c55e" : "#737373"}
                />
                <View className="ml-2 flex-1">
                  <Text className="text-base font-semibold text-white">
                    {text.free.saveTemplate}
                  </Text>
                  <Text className="text-xs text-neutral-500">
                    {text.free.saveTemplateHint}
                  </Text>
                </View>
              </Pressable>
            </View>
          )}

          <Text className="mb-2 mt-5 text-sm font-semibold text-neutral-300">
            {text.feeling.title}
          </Text>
          <View className="flex-row gap-2">
            {FEELINGS.map((value) => {
              const selected = feeling === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => onFeeling(selected ? null : value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={text.feeling.labels[value]}
                  className={
                    selected ?
                      "flex-1 items-center rounded-2xl border border-green-500 bg-green-500/15 py-2"
                    : "flex-1 items-center rounded-2xl border border-neutral-800 bg-[#0A0A0A] py-2 active:opacity-70"
                  }
                >
                  <Text className="text-xl">{FEELING_EMOJI[value]}</Text>
                  <Text
                    className={
                      selected ?
                        "mt-0.5 text-[11px] font-semibold text-green-400"
                      : "mt-0.5 text-[11px] text-neutral-500"
                    }
                    numberOfLines={1}
                  >
                    {text.feeling.labels[value]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={notes}
            onChangeText={onNotes}
            placeholder={text.feeling.notesPlaceholder}
            placeholderTextColor="#737373"
            accessibilityLabel={text.feeling.notesLabel}
            multiline
            maxLength={1000}
            textAlignVertical="top"
            className="mt-3 min-h-[64px] rounded-2xl border border-neutral-800 bg-[#0A0A0A] px-4 py-3 text-base text-white"
          />

          {suspicion && (
            <View className="mt-4 flex-row items-center rounded-xl bg-amber-500/10 px-3 py-2">
              <Text className="mr-2 text-base">⚠️</Text>
              <Text className="flex-1 text-sm text-amber-300">
                {text.suspect[suspicion]}
              </Text>
            </View>
          )}

          {saveFailed && (
            <Text className="mt-4 text-center text-sm font-semibold text-red-500">
              {failedMessage ?? text.saveFailed}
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
              : suspicion ? text.suspect.saveAnyway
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
                {text.suspect.discard}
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
                text.notYet
              : text.keepTraining}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
