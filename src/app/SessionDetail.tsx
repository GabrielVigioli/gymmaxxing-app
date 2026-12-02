import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import ShareSheet from "@/components/share/ShareSheet";
import WorkoutShareCard, {
  toShareExercises,
  toShareMuscles,
} from "@/components/share/WorkoutShareCard";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";
import { formatTime } from "@/utils/formatTime";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { usePreferences } from "@/lib/preferences";
import {
  UnitSystem,
  formatLoad,
  formatVolume,
  formatWeight,
  weightUnit,
} from "@/utils/units";
import { isBodyweight } from "@/data/exercises";
import { loadExerciseHistory } from "@/lib/exerciseHistory";
import { updateWorkoutSession } from "@/lib/saveWorkoutSession";
import SetEffortPicker, { SetFlagPicker } from "@/components/execute/SetEffortPicker";
import { SetFlag } from "@/types/workoutSession";
import SessionCoachCard from "@/components/coach/SessionCoachCard";
import { cleanDecimal } from "@/components/progress/BodyWeightCard";
import {
  EditExercise,
  EditSet,
  toEditSet,
  toUpdatePayload,
} from "@/utils/sessionEdit";
import { createUuid } from "@/utils/uuid";
import {
  BeatenRecord,
  recordLabel,
  beatenRecords,
  recordSetIndexes,
} from "@/utils/personalRecords";
import { exerciseLabel, useI18n } from "@/i18n";

type DetailSet = {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number | null;
  flag: SetFlag | null;
  flagReps: number | null;
  completedAt: string;
};

type DetailExercise = {
  id: string;
  workoutExerciseId: string | null;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight: number | null;
  notes: string | null;
  sets: DetailSet[];
  warmups: DetailSet[];
  records: BeatenRecord[];
  recordSets: Set<number>;
};

type SessionDetail = {
  workoutName: string;
  startedAt: string;
  durationSeconds: number;
  exercises: DetailExercise[];
};

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <Text
        className="text-xl font-bold text-white"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="mt-1 text-xs text-neutral-500">{label}</Text>
    </View>
  );
}

const inputClass =
  "h-10 rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-0 text-center text-base font-semibold text-white";

// Um exercício no modo edição: carga, reps e RPE por série, apagar/adicionar
// série, nota e apagar o exercício
function EditExerciseCard({
  exercise,
  unitSystem,
  onChange,
  onRemove,
}: {
  exercise: EditExercise;
  unitSystem: UnitSystem;
  onChange: (exercise: EditExercise) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const bodyweight = isBodyweight(exercise.name);
  const unit = weightUnit(unitSystem);
  const name = exerciseLabel(exercise.name);

  const updateSet = (key: string, patch: Partial<EditSet>) =>
    onChange({
      ...exercise,
      sets: exercise.sets.map((set) =>
        set.key === key ? { ...set, ...patch } : set,
      ),
    });

  // Série nova copia carga e reps da última de trabalho
  const addSet = () => {
    const last = exercise.sets.filter((set) => !set.isWarmup).at(-1);
    onChange({
      ...exercise,
      sets: [
        ...exercise.sets,
        {
          key: createUuid(),
          isWarmup: false,
          weight: last?.weight ?? "",
          reps: last?.reps ?? "",
          rpe: null,
          flag: null,
          flagReps: null,
          completedAt: null,
          savedKg: null,
          initialWeight: "",
        },
      ],
    });
  };

  // Numeração separada para aquecimento e trabalho, como no resto do app
  let warmupCount = 0;
  let workCount = 0;

  return (
    <View className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <View className="flex-row items-center justify-between">
        <Text className="flex-1 pr-3 text-base font-bold text-white">
          {name}
        </Text>
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t.progress.session.removeExercise(name)}
          className="h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Ionicons name="trash-outline" size={16} color="#ef4444" />
        </Pressable>
      </View>

      {exercise.sets.map((set) => {
        const label =
          set.isWarmup ?
            t.execute.warmup.title(++warmupCount)
          : t.progress.session.set(++workCount);
        return (
          <View key={set.key} className="mt-3">
            <View className="flex-row items-center gap-2">
              <Text
                className={`flex-1 text-sm ${set.isWarmup ? "text-amber-400" : "text-neutral-500"}`}
                numberOfLines={1}
              >
                {label}
              </Text>
              <TextInput
                value={set.weight}
                onChangeText={(value) =>
                  updateSet(set.key, { weight: cleanDecimal(value) })
                }
                keyboardType="decimal-pad"
                placeholder={bodyweight ? "BW" : "0"}
                placeholderTextColor="#52525b"
                accessibilityLabel={`${label}, ${bodyweight ? t.execute.extraWeight : t.execute.weight} (${unit})`}
                maxLength={6}
                className={`w-20 ${inputClass}`}
              />
              <Text className="text-sm text-neutral-500">{unit} ×</Text>
              <TextInput
                value={set.reps}
                onChangeText={(value) =>
                  updateSet(set.key, { reps: value.replace(/\D/g, "") })
                }
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#52525b"
                accessibilityLabel={`${label}, ${t.execute.reps}`}
                maxLength={3}
                className={`w-14 ${inputClass}`}
              />
              <Pressable
                onPress={() =>
                  onChange({
                    ...exercise,
                    sets: exercise.sets.filter((item) => item.key !== set.key),
                  })
                }
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.progress.session.removeSet(label)}
                className="h-9 w-9 items-center justify-center active:opacity-70"
              >
                <Ionicons name="close" size={18} color="#a3a3a3" />
              </Pressable>
            </View>
            {!set.isWarmup && (
              <>
                <SetEffortPicker
                  rpe={set.rpe}
                  onChange={(rpe) => updateSet(set.key, { rpe })}
                />
                <SetFlagPicker
                  flag={set.flag}
                  flagReps={set.flagReps}
                  reps={Number(set.reps) || 0}
                  onChange={(flag, flagReps) => updateSet(set.key, { flag, flagReps })}
                />
              </>
            )}
          </View>
        );
      })}

      <Pressable
        onPress={addSet}
        accessibilityRole="button"
        hitSlop={8}
        className="mt-3 flex-row items-center self-start rounded-full border border-neutral-700 px-3 py-2 active:opacity-70"
      >
        <Ionicons name="add" size={14} color="#d4d4d4" />
        <Text className="ml-1.5 text-sm font-semibold text-neutral-300">
          {t.progress.session.addSet}
        </Text>
      </Pressable>

      <TextInput
        value={exercise.notes}
        onChangeText={(notes) => onChange({ ...exercise, notes })}
        placeholder={t.execute.notes.placeholder}
        placeholderTextColor="#737373"
        accessibilityLabel={t.execute.notes.title}
        multiline
        maxLength={500}
        textAlignVertical="top"
        className="mt-3 min-h-[64px] rounded-2xl border border-neutral-800 bg-[#0F0F0F] px-4 py-3 text-base text-white"
      />
    </View>
  );
}

export default function SessionDetailScreen() {
  const { t } = useI18n();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const { unitSystem } = usePreferences();
  const [notFound, setNotFound] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);
  // Modo edição: null fora dele. Se salvar falhar, as edições ficam aqui
  const [editing, setEditing] = useState<EditExercise[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<"network" | "empty" | null>(
    null,
  );

  const startEditing = () => {
    if (!detail) return;
    setSaveError(null);
    setEditing(
      detail.exercises.map((exercise) => ({
        key: exercise.id,
        workoutExerciseId: exercise.workoutExerciseId,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        targetSets: exercise.targetSets,
        targetReps: exercise.targetReps,
        targetWeight: exercise.targetWeight,
        notes: exercise.notes ?? "",
        sets: [
          ...exercise.warmups.map((set) =>
            toEditSet({ ...set, isWarmup: true }, unitSystem),
          ),
          ...exercise.sets.map((set) =>
            toEditSet({ ...set, isWarmup: false }, unitSystem),
          ),
        ],
      })),
    );
  };

  const saveEdits = async () => {
    if (!editing || saving) return;
    if (editing.length === 0) {
      setSaveError("empty");
      return;
    }

    setSaving(true);
    setSaveError(null);
    const saved = await updateWorkoutSession(
      sessionId,
      toUpdatePayload(editing, unitSystem),
    );

    if (!saved) {
      setSaving(false);
      setSaveError("network");
      return;
    }

    // Recarrega para recalcular séries, volume e recordes com os dados novos
    await loadSession();
    setSaving(false);
    setEditing(null);
  };

  const deleteSession = async () => {
    if (deleting) return;

    setDeleting(true);
    setDeleteFailed(false);

    const { error } = await supabase
      .from("workout_sessions")
      .delete()
      .eq("id", sessionId);

    setDeleting(false);

    if (error) {
      console.log("Erro ao deletar sessão:", error);
      setDeleteFailed(true);
      return;
    }

    setDeleteDialogVisible(false);
    router.back();
  };

  const loadSession = async () => {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select("*, session_exercises(*, session_sets(*))")
      .eq("id", sessionId)
      .single();

    if (error) {
      console.log("Erro ao buscar sessão:", error);
      setNotFound(true);
      return;
    }

    // Recordes comparados só com os treinos feitos antes deste
    const earlier = await loadExerciseHistory(
      data.session_exercises.map((exercise) => exercise.name),
      data.started_at,
    );

    const exercises: DetailExercise[] = [...data.session_exercises]
      .sort((a, b) => a.position - b.position)
      .map((exercise) => {
        const toDetail = (set: (typeof exercise.session_sets)[number]) => ({
          id: set.id,
          setNumber: set.set_number,
          weight: set.weight,
          reps: set.reps,
          rpe: set.rpe,
          flag: set.flag as SetFlag | null,
          flagReps: set.flag_reps ?? null,
          completedAt: set.completed_at,
        });
        const ordered = [...exercise.session_sets].sort(
          (a, b) => a.set_number - b.set_number,
        );
        // Recordes e contagem usam só as séries de trabalho; o volume inclui o aquecimento
        const sets = ordered.filter((set) => !set.is_warmup).map(toDetail);
        const warmups = ordered.filter((set) => set.is_warmup).map(toDetail);
        const previous = earlier.best[exercise.name];

        return {
          id: exercise.id,
          workoutExerciseId: exercise.workout_exercise_id,
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          targetSets: exercise.target_sets,
          targetReps: exercise.target_reps,
          targetWeight: exercise.target_weight,
          notes: exercise.notes,
          sets,
          warmups,
          records: beatenRecords(sets, previous, isBodyweight(exercise.name)),
          recordSets: recordSetIndexes(sets, previous, isBodyweight(exercise.name)),
        };
      });

    setDetail({
      workoutName: data.workout_name,
      startedAt: data.started_at,
      durationSeconds: Math.max(
        0,
        Math.floor(
          (new Date(data.finished_at).getTime() -
            new Date(data.started_at).getTime()) /
            1000,
        ),
      ),
      exercises,
    });
  };

  useEffect(() => {
    loadSession();
  }, []);

  const header = (
    <Pressable
      onPress={() => router.back()}
      className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
    >
      <Text className="text-lg font-bold text-white">‹</Text>
    </Pressable>
  );

  if (notFound) {
    return (
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
        {header}
        <Text className="text-2xl font-bold text-white">
          {t.progress.session.notFound}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {t.progress.session.notFoundHint}
        </Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
        {header}
        <View className="flex-1 items-center justify-center pb-24">
          <ActivityIndicator size="small" color="#22c55e" />
        </View>
      </View>
    );
  }

  const allSets = detail.exercises.flatMap((exercise) => exercise.sets);
  // Volume inclui o aquecimento; séries e recordes usam só as de trabalho
  const totalVolume = detail.exercises
    .flatMap((exercise) => [...exercise.warmups, ...exercise.sets])
    .reduce((acc, set) => acc + set.weight * set.reps, 0);

  return (
    // Android edge-to-edge não redimensiona a janela; no iOS a ScrollView já ajusta
    <KeyboardAvoidingView
      behavior={Platform.OS === "android" ? "padding" : undefined}
      className="flex-1 bg-[#0A0A0A] pt-16"
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View className="flex-row items-start justify-between">
          {header}
          {!editing && (
            <Pressable
              onPress={startEditing}
              accessibilityRole="button"
              className="h-10 flex-row items-center rounded-full bg-neutral-800 px-4 active:opacity-70"
            >
              <Ionicons name="create-outline" size={16} color="#fff" />
              <Text className="ml-1.5 text-sm font-semibold text-white">
                {t.progress.session.edit}
              </Text>
            </Pressable>
          )}
        </View>

        <Text className="text-3xl font-bold text-white">
          {detail.workoutName}
        </Text>
        <Text className="mt-1 text-sm text-neutral-400">
          {formatSessionDate(detail.startedAt)}
        </Text>

        <View className="mt-6 flex-row gap-3">
          <StatTile
            label={t.progress.session.duration}
            value={formatTime(detail.durationSeconds)}
          />
          <StatTile
            label={t.progress.session.sets}
            value={String(allSets.length)}
          />
          <StatTile
            label={t.progress.session.volume}
            value={formatVolume(totalVolume, unitSystem)}
          />
        </View>

        <Text className="mt-8 mb-3 text-lg font-bold text-white">
          {t.progress.session.exercises}
        </Text>

        {editing?.map((exercise) => (
          <EditExerciseCard
            key={exercise.key}
            exercise={exercise}
            unitSystem={unitSystem}
            onChange={(changed) =>
              setEditing((current) =>
                current?.map((item) =>
                  item.key === changed.key ? changed : item,
                ) ?? null,
              )
            }
            onRemove={() =>
              setEditing((current) =>
                current?.filter((item) => item.key !== exercise.key) ?? null,
              )
            }
          />
        ))}

        {!editing && sessionId && (
          <SessionCoachCard sessionId={sessionId} className="mb-3" />
        )}

        {!editing && detail.exercises.map((exercise) => (
          <View
            key={exercise.id}
            className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
          >
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-base font-bold text-white">
                {exerciseLabel(exercise.name)}
              </Text>
              <Text
                className={
                  exercise.sets.length > 0 ?
                    "text-sm font-semibold text-green-500"
                  : "text-sm font-semibold text-neutral-500"
                }
              >
                {exercise.sets.length > 0 ?
                  t.progress.session.setsDone(
                    exercise.sets.length,
                    exercise.targetSets,
                  )
                : t.progress.session.skipped}
              </Text>
            </View>

            {exercise.records.length > 0 && (
              <View className="mt-2 flex-row flex-wrap gap-2">
                {exercise.records.map((record) => (
                  <View
                    key={record.kind}
                    className="rounded-full bg-amber-500/15 px-3 py-1"
                  >
                    <Text className="text-xs font-bold text-amber-400">
                      {t.progress.session.recordBadge(
                        recordLabel(record.kind),
                        record.kind === "volume" ?
                          formatVolume(record.current, unitSystem)
                        : formatWeight(record.current, unitSystem),
                      )}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {exercise.warmups.map((set) => (
              <View
                key={set.id}
                className="mt-2 flex-row items-center"
              >
                <Text className="flex-1 text-sm text-amber-400">
                  {t.execute.warmup.title(set.setNumber)}
                </Text>
                <Text
                  className="text-sm font-semibold text-neutral-300"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatLoad(set.weight, unitSystem, isBodyweight(exercise.name))}{" "}
                  × {set.reps}
                </Text>
                <Text className="flex-1 text-right text-sm text-neutral-500"> </Text>
              </View>
            ))}

            {exercise.sets.map((set, index) => (
              <View
                key={set.id}
                className="mt-2 flex-row items-center"
              >
                <Text className="flex-1 text-sm text-neutral-500">
                  {t.progress.session.set(set.setNumber)}
                  {exercise.recordSets.has(index) && (
                    <Text className="font-bold text-amber-400">
                      {t.progress.session.pr}
                    </Text>
                  )}
                </Text>
                <Text
                  className="text-sm font-semibold text-neutral-300"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatLoad(set.weight, unitSystem, isBodyweight(exercise.name))}{" "}
                  × {set.reps}
                </Text>
                <Text className="flex-1 text-right text-sm text-neutral-500">
                  {[
                    set.flag && t.execute.setFlag[set.flag],
                    set.rpe !== null && `RPE ${set.rpe}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
            ))}

            {exercise.notes && (
              <Text className="mt-3 text-sm text-neutral-400">
                <Text className="font-semibold text-neutral-300">
                  {t.execute.notes.title}:{" "}
                </Text>
                {exercise.notes}
              </Text>
            )}
          </View>
        ))}

        {editing ?
          <>
            {saveError && (
              <Text className="mt-4 text-center text-sm text-red-400">
                {saveError === "empty" ?
                  t.progress.session.keepOneExercise
                : t.progress.session.saveFailed}
              </Text>
            )}
            <Pressable
              onPress={saveEdits}
              disabled={saving}
              accessibilityRole="button"
              className="mt-4 rounded-2xl bg-green-500 py-4 active:opacity-80"
              style={{ opacity: saving ? 0.6 : 1 }}
            >
              <Text className="text-center text-base font-bold text-white">
                {saving ? t.common.saving : t.common.save}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setEditing(null);
                setSaveError(null);
              }}
              disabled={saving}
              accessibilityRole="button"
              className="mt-4 rounded-2xl border border-neutral-700 py-4 active:opacity-70"
            >
              <Text className="text-center text-base font-bold text-neutral-300">
                {t.common.cancel}
              </Text>
            </Pressable>
          </>
        : <>
            <Pressable
              onPress={() => setShareVisible(true)}
              className="mt-4 rounded-2xl bg-green-500 py-4 active:opacity-80"
            >
              <Text className="text-center text-base font-bold text-white">
                {t.progress.session.share}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setDeleteDialogVisible(true)}
              className="mt-4 rounded-2xl border border-red-600/40 py-4 active:opacity-70"
            >
              <Text className="text-center text-base font-bold text-red-500">
                {t.progress.session.delete}
              </Text>
            </Pressable>
          </>
        }
      </ScrollView>

      <ShareSheet
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        renderCard={(width, background) => (
          <WorkoutShareCard
            workoutName={detail.workoutName}
            dateLabel={formatCardDate(detail.startedAt)}
            durationSeconds={detail.durationSeconds}
            totalSets={allSets.length}
            totalVolume={totalVolume}
            unitSystem={unitSystem}
            muscles={toShareMuscles(
              detail.exercises.map((exercise) => ({
                name: exercise.name,
                muscleGroup: exercise.muscleGroup,
                sets: exercise.sets.length,
              })),
            )}
            exercises={toShareExercises(
              detail.exercises.map((exercise) => ({
                name: exercise.name,
                sets: exercise.sets,
                hasRecord: exercise.records.length > 0,
              })),
            )}
            width={width}
            background={background}
          />
        )}
      />

      <ConfirmDialog
        visible={deleteDialogVisible}
        title={
          deleteFailed ?
            t.progress.session.deleteFailedTitle
          : t.progress.session.deleteTitle
        }
        message={
          deleteFailed ?
            t.common.connectionError
          : t.progress.session.deleteMessage(
              detail.workoutName,
              formatSessionDate(detail.startedAt),
            )
        }
        confirmLabel={
          deleting ? t.common.deleting
          : deleteFailed ?
            t.common.tryAgain
          : t.common.delete
        }
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={deleteSession}
        onCancel={() => {
          if (deleting) return;
          setDeleteFailed(false);
          setDeleteDialogVisible(false);
        }}
      />
    </KeyboardAvoidingView>
  );
}
