import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useEffect, useState } from "react";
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
import { formatLoad, formatVolume, formatWeight } from "@/utils/units";
import { isBodyweight } from "@/data/exercises";
import { loadExerciseHistory } from "@/lib/exerciseHistory";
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
};

type DetailExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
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
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          targetSets: exercise.target_sets,
          sets,
          warmups,
          records: beatenRecords(sets, previous),
          recordSets: recordSetIndexes(sets, previous),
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
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        {header}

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

        {detail.exercises.map((exercise) => (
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
                  {set.rpe !== null ? `RPE ${set.rpe}` : ""}
                </Text>
              </View>
            ))}
          </View>
        ))}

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
    </View>
  );
}
