import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { usePreferences } from "@/lib/preferences";
import { formatVolume, formatWeight } from "@/utils/units";
import { formatSessionDate } from "@/utils/formatSessionDate";
import {
  ExerciseRecords,
  RECORD_KINDS,
  recordLabel,
  RecordEvent,
  RecordKind,
  buildRecordBoard,
} from "@/utils/personalRecords";
import { exerciseLabel, useI18n } from "@/i18n";

const RECENT_SHOWN = 10;

export default function PersonalRecordsScreen() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [exercises, setExercises] = useState<ExerciseRecords[]>([]);
  const [events, setEvents] = useState<RecordEvent[]>([]);

  const formatValue = (kind: RecordKind, value: number) =>
    kind === "volume" ?
      formatVolume(value, unitSystem)
    : formatWeight(value, unitSystem);

  const openSession = (sessionId: string) =>
    router.push({ pathname: "/SessionDetail", params: { sessionId } });

  const loadRecords = async () => {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select("id, started_at, session_exercises(name, session_sets(weight, reps))")
      .eq("session_exercises.session_sets.is_warmup", false);

    if (error) {
      console.log("Erro ao buscar recordes:", error);
      setLoadFailed(true);
      setLoading(false);
      return;
    }

    const board = buildRecordBoard(
      data.map((session) => ({
        id: session.id,
        startedAt: session.started_at,
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          sets: exercise.session_sets,
        })),
      })),
    );

    setLoadFailed(false);
    setExercises(board.exercises);
    setEvents(board.events);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, []),
  );

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">
          {t.progress.records.title}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {t.progress.records.subtitle}
        </Text>

        {loading ?
          <View className="mt-8 items-center py-12">
            <ActivityIndicator size="small" color="#22c55e" />
          </View>
        : loadFailed ?
          <Pressable
            onPress={() => {
              setLoading(true);
              loadRecords();
            }}
            className="mt-8 rounded-3xl border border-red-600/40 bg-red-600/10 p-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">
              {t.progress.records.loadFailed}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        : exercises.length === 0 ?
          <View className="mt-8 items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <Text className="text-4xl">🏆</Text>
            <Text className="mt-4 text-center text-xl font-bold text-white">
              {t.progress.records.emptyTitle}
            </Text>
            <Text className="mt-2 max-w-[280px] text-center text-sm leading-5 text-neutral-400">
              {t.progress.records.emptyText}
            </Text>
          </View>
        : <>
            {events.length > 0 && (
              <View className="mt-8">
                <Text className="mb-3 text-xl font-bold text-white">
                  {t.progress.records.recent}
                </Text>
                {events.slice(0, RECENT_SHOWN).map((event, index) => (
                  <Pressable
                    key={`${event.sessionId}-${event.name}-${event.kind}-${index}`}
                    onPress={() => openSession(event.sessionId)}
                    className="mb-2 flex-row items-center rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 active:opacity-80"
                  >
                    <Text className="mr-3 text-xl">🏆</Text>
                    <View className="flex-1 pr-3">
                      <Text className="text-base font-bold text-white">
                        {exerciseLabel(event.name)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-neutral-500">
                        {recordLabel(event.kind)} ·{" "}
                        {formatSessionDate(event.date)}
                      </Text>
                    </View>
                    <Text
                      className="text-sm text-neutral-400"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatValue(event.kind, event.previous)} →{" "}
                      <Text className="font-bold text-amber-400">
                        {formatValue(event.kind, event.current)}
                      </Text>
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Text className="mb-3 mt-8 text-xl font-bold text-white">
              {t.progress.records.allLifts}
            </Text>
            {exercises.map((exercise) => (
              <View
                key={exercise.name}
                className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
              >
                <Text className="mb-3 text-base font-bold text-white">
                  {exerciseLabel(exercise.name)}
                </Text>
                <View className="flex-row gap-2">
                  {RECORD_KINDS.map((kind) => {
                    const mark = exercise.marks[kind];

                    return (
                      <Pressable
                        key={kind}
                        disabled={!mark}
                        onPress={() => mark && openSession(mark.sessionId)}
                        className="flex-1 rounded-xl bg-[#0A0A0A] px-3 py-2 active:opacity-70"
                      >
                        <Text className="text-xs text-neutral-500">
                          {recordLabel(kind)}
                        </Text>
                        <Text
                          className="mt-1 text-sm font-bold text-white"
                          style={{ fontVariant: ["tabular-nums"] }}
                        >
                          {mark ? formatValue(kind, mark.value) : "—"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        }
      </ScrollView>
    </View>
  );
}
